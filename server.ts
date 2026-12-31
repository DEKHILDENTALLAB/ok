import 'dotenv/config';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import multer from 'multer';
import nodemailer from 'nodemailer';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildOrderSlipEmailHtml,
  formatFrenchDate,
  formatIsoDateToFrench,
  generateOrderNumber,
  isDeliveryDateBeforeOrderDate,
  type OrderSlipData,
  type OrderSlipRestoration,
} from './src/utils/orderSlip.ts';
import {
  computeBridgeGroups,
  formatBridgeSpan,
  pruneBridgeLinks,
} from './src/utils/dentalSelection.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const DEFAULT_LAB_EMAIL = 'labodekhil@gmail.com';
const ADMIN_EMAILS = ['dekhiljasser50@gmail.com', 'labodekhil@gmail.com'];
const MAX_TOTAL_ATTACHMENT_BYTES = 22 * 1024 * 1024; // 22 MB safe margin for Gmail
const MAX_SINGLE_FILE_BYTES = 20 * 1024 * 1024;
const MAX_FILES_PER_ORDER = 15;

function loadFirebaseProjectId(): string {
  try {
    const cfgPath = path.resolve(__dirname, 'firebase-applet-config.json');
    if (fs.existsSync(cfgPath)) {
      const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as { projectId?: unknown };
      if (typeof parsed.projectId === 'string' && parsed.projectId.trim()) {
        return parsed.projectId.trim();
      }
    }
  } catch {
    // Fallback below
  }
  return '';
}

const FIREBASE_PROJECT_ID = loadFirebaseProjectId();

let cachedGoogleCerts: { certs: Record<string, string>; expiresAt: number } | null = null;

async function getGoogleSecureTokenCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (cachedGoogleCerts && now < cachedGoogleCerts.expiresAt) {
    return cachedGoogleCerts.certs;
  }
  const resp = await fetch(
    'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com'
  );
  if (!resp.ok) {
    throw new Error('Impossible de récupérer les certificats Firebase.');
  }
  const certs = (await resp.json()) as Record<string, string>;
  const cacheControl = resp.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const ttlSec = maxAgeMatch ? Math.max(300, Math.min(Number(maxAgeMatch[1]), 21600)) : 3600;
  cachedGoogleCerts = { certs, expiresAt: now + ttlSec * 1000 };
  return certs;
}

function decodeBase64Url(segment: string): Buffer {
  const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
  return Buffer.from(padded, 'base64');
}

async function verifyAdminIdToken(
  authHeader: string | undefined
): Promise<{ uid: string; email: string } | null> {
  if (!FIREBASE_PROJECT_ID || !authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  try {
    const header = JSON.parse(decodeBase64Url(parts[0]).toString('utf8')) as {
      alg?: string;
      kid?: string;
    };
    if (header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid) {
      return null;
    }

    const certs = await getGoogleSecureTokenCerts();
    const cert = certs[header.kid];
    if (!cert) return null;

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${parts[0]}.${parts[1]}`);
    verifier.end();
    const signature = decodeBase64Url(parts[2]);
    if (!verifier.verify(cert, signature)) {
      return null;
    }

    const payload = JSON.parse(decodeBase64Url(parts[1]).toString('utf8')) as {
      iss?: string;
      aud?: string;
      sub?: string;
      exp?: number;
      iat?: number;
      email?: string;
      email_verified?: boolean;
    };
    const nowSec = Math.floor(Date.now() / 1000);
    if (
      payload.iss !== `https://securetoken.google.com/${FIREBASE_PROJECT_ID}` ||
      payload.aud !== FIREBASE_PROJECT_ID ||
      typeof payload.sub !== 'string' ||
      !payload.sub ||
      typeof payload.exp !== 'number' ||
      payload.exp <= nowSec ||
      typeof payload.iat !== 'number' ||
      payload.iat > nowSec + 300 ||
      typeof payload.email !== 'string' ||
      payload.email_verified !== true ||
      !ADMIN_EMAILS.includes(payload.email.trim().toLowerCase())
    ) {
      return null;
    }

    return { uid: payload.sub, email: payload.email.trim().toLowerCase() };
  } catch {
    return null;
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const notifiedOrderIds = new Set<string>();
const notifyRateBuckets = new Map<string, { count: number; resetAt: number }>();

function checkNotifyRateLimit(key: string): boolean {
  const now = Date.now();
  const current = notifyRateBuckets.get(key);
  if (!current || now > current.resetAt) {
    notifyRateBuckets.set(key, { count: 1, resetAt: now + 15 * 60 * 1000 });
    return true;
  }
  if (current.count >= 40) return false;
  current.count += 1;
  return true;
}

function buildOrderReceivedDoctorEmail(params: {
  orderId: string;
  doctorName: string;
  patientName?: string;
  requestTypeLabel?: string;
  orderDate?: string;
  selectedTeeth?: string[];
  shadeCode?: string;
}): { subject: string; text: string; html: string } {
  const safeOrderRef = params.orderId.slice(0, 32);
  const subject = sanitizeHeaderValue(
    `[Dekhil Dental Lab] Commande reçue — En cours de traitement${params.patientName ? ` (${params.patientName})` : ''}`
  );

  const textLines = [
    `Bonjour ${params.doctorName},`,
    '',
    `Nous vous confirmons la bonne réception de votre demande au laboratoire Dekhil Dental Lab.`,
    `Votre commande est désormais en cours de traitement par notre équipe technique.`,
    '',
    `Récapitulatif :`,
    `- Référence : ${safeOrderRef}`,
    params.orderDate ? `- Date d’envoi : ${params.orderDate}` : '',
    params.requestTypeLabel ? `- Objet : ${params.requestTypeLabel}` : '',
    params.patientName ? `- Patient : ${params.patientName}` : '',
    params.selectedTeeth && params.selectedTeeth.length > 0
      ? `- Dents concernées (FDI) : ${params.selectedTeeth.join(', ')}`
      : '',
    params.shadeCode ? `- Teinte VITA : ${params.shadeCode}` : '',
    '',
    `Nous vous tiendrons informé(e) dès que le travail sera prêt ou si une précision complémentaire est nécessaire.`,
    '',
    `Cordialement,`,
    `Dekhil Dental Lab — Hammam-Sousse`,
    `2 Rue Amman, 4011 Hammam-Sousse`,
    `Tél : 52 045 055 · ${DEFAULT_LAB_EMAIL}`,
  ].filter(Boolean);

  const detailRows: Array<[string, string]> = [
    ['Référence', safeOrderRef],
    ...(params.orderDate ? [['Date d’envoi', params.orderDate] as [string, string]] : []),
    ...(params.requestTypeLabel ? [['Objet', params.requestTypeLabel] as [string, string]] : []),
    ...(params.patientName ? [['Patient', params.patientName] as [string, string]] : []),
    ...(params.selectedTeeth && params.selectedTeeth.length > 0
      ? [['Dents (FDI)', params.selectedTeeth.join(', ')] as [string, string]]
      : []),
    ...(params.shadeCode ? [['Teinte VITA', params.shadeCode] as [string, string]] : []),
  ];

  const rowsHtml = detailRows
    .map(
      ([label, val]) => `
        <tr>
          <td style="padding:7px 0;color:#66798c;font-size:13px;border-bottom:1px solid #ebf1f5;width:36%;">${escapeHtml(label)}</td>
          <td style="padding:7px 0;color:#082a4e;font-size:13px;font-weight:600;border-bottom:1px solid #ebf1f5;">${escapeHtml(val)}</td>
        </tr>`
    )
    .join('');

  const html = `<!doctype html>
<html lang="fr">
  <body style="margin:0;padding:24px;background:#f4f7f9;font-family:Arial,Helvetica,sans-serif;color:#1e2e3e;">
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #dce5ec;border-radius:10px;overflow:hidden;">
      <tr>
        <td style="background:#082a4e;padding:20px 24px;color:#ffffff;">
          <p style="margin:0;font-size:11px;letter-spacing:0.16em;text-transform:uppercase;color:#5cd0d5;font-weight:bold;">Dekhil Dental Lab</p>
          <h1 style="margin:6px 0 0;font-size:20px;line-height:1.3;">Commande reçue — En cours de traitement</h1>
        </td>
      </tr>
      <tr>
        <td style="padding:24px;">
          <p style="margin:0 0 12px;font-size:14px;line-height:1.6;">Bonjour <strong>${escapeHtml(params.doctorName)}</strong>,</p>
          <p style="margin:0 0 18px;font-size:14px;line-height:1.6;">
            Nous vous confirmons la bonne réception de votre demande au laboratoire <strong>Dekhil Dental Lab</strong>.
            Votre commande est actuellement <strong>en cours de traitement</strong> par notre équipe technique.
          </p>
          <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="border-collapse:collapse;margin:0 0 18px;">
            ${rowsHtml}
          </table>
          <p style="margin:0;font-size:13px;line-height:1.6;color:#4a5d70;">
            Nous reviendrons vers vous si une précision complémentaire est nécessaire ou dès que la prothèse sera prête.
          </p>
        </td>
      </tr>
      <tr>
        <td style="background:#f4f7f9;padding:14px 24px;border-top:1px solid #dce5ec;font-size:12px;color:#66798c;line-height:1.5;">
          <strong style="color:#082a4e;">Dekhil Dental Lab</strong> — 2 Rue Amman, 4011 Hammam-Sousse<br />
          Tél : 52 045 055 · ${escapeHtml(DEFAULT_LAB_EMAIL)}
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { subject, text: textLines.join('\n'), html };
}

const STL_EXTENSIONS = ['.stl', '.ply', '.obj', '.zip'];
const IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.heic', '.heif'];

const REQUEST_TYPE_LABELS: Record<string, string> = {
  decouverte: 'Offre de découverte (−50 % sur 1ère commande)',
  devis: 'Demande de devis',
  empreinte: 'Envoi / collecte d’empreinte',
  reparation: 'Réparation / urgence',
  renseignement: 'Renseignement technique',
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function sanitizeHeaderValue(value: string, maxLen = 140): string {
  return value.replace(/[\r\n\0]+/g, ' ').trim().slice(0, maxLen);
}

function sanitizeFilename(value: string): string {
  const base = path.basename(value).replace(/[\r\n\0/\\]+/g, '_').trim();
  return base.slice(0, 120) || 'fichier';
}

function makeUniqueFilename(rawName: string, usedNames: Set<string>): string {
  const clean = sanitizeFilename(rawName);
  const key = clean.toLowerCase();
  if (!usedNames.has(key)) {
    usedNames.add(key);
    return clean;
  }
  const ext = path.extname(clean);
  const stem = ext ? clean.slice(0, -ext.length) : clean;
  let counter = 2;
  while (counter < 1000) {
    const candidate = `${stem}_${counter}${ext}`.slice(0, 120);
    const candidateKey = candidate.toLowerCase();
    if (!usedNames.has(candidateKey)) {
      usedNames.add(candidateKey);
      return candidate;
    }
    counter += 1;
  }
  return clean;
}

const MIME_BY_EXTENSION: Record<string, string> = {
  '.stl': 'model/stl',
  '.ply': 'application/octet-stream',
  '.obj': 'text/plain',
  '.zip': 'application/zip',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.heic': 'image/heic',
  '.heif': 'image/heif',
};

function getAttachmentContentType(filename: string, fallbackMime?: string): string {
  const ext = path.extname(filename).toLowerCase();
  if (ext in MIME_BY_EXTENSION) {
    return MIME_BY_EXTENSION[ext];
  }
  if (fallbackMime && fallbackMime !== 'application/octet-stream') {
    return fallbackMime;
  }
  return 'application/octet-stream';
}

function hasAllowedExtension(filename: string, allowed: string[]): boolean {
  const lower = filename.toLowerCase();
  return allowed.some((ext) => lower.endsWith(ext));
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1).replace('.', ',')} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(2).replace('.', ',')} Mo`;
}

function cleanEnvValue(raw: string | undefined, fallback = ''): string {
  const trimmed = (raw || fallback).trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function getEmailConfig() {
  const host = cleanEnvValue(process.env.SMTP_HOST, 'smtp.gmail.com') || 'smtp.gmail.com';
  const portRaw = cleanEnvValue(process.env.SMTP_PORT, '465');
  const port = Number(portRaw) || 465;
  const user = cleanEnvValue(process.env.SMTP_USER).replace(/\s+/g, '');
  const passRaw = cleanEnvValue(process.env.SMTP_PASS);
  // Google displays 16-char App Passwords with spaces (e.g. "abcd efgh ijkl mnop")
  const pass =
    host.toLowerCase().includes('gmail.com') && !passRaw.startsWith('re_')
      ? passRaw.replace(/[\s-]+/g, '')
      : passRaw;
  const resendApiKey =
    cleanEnvValue(process.env.RESEND_API_KEY) || (passRaw.startsWith('re_') ? passRaw : '');
  const rawResendFrom = cleanEnvValue(
    process.env.RESEND_FROM,
    'Dekhil Dental Lab <onboarding@resend.dev>'
  );
  const FROM_FORMAT_REGEX = /^(?:[^<>]+<\s*[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+\s*>|[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+)$/;
  const resendFrom = FROM_FORMAT_REGEX.test(rawResendFrom)
    ? rawResendFrom
    : 'Dekhil Dental Lab <onboarding@resend.dev>';
  const labEmailRaw = cleanEnvValue(process.env.LAB_EMAIL, DEFAULT_LAB_EMAIL);
  const labEmail = EMAIL_REGEX.test(labEmailRaw) ? labEmailRaw : DEFAULT_LAB_EMAIL;

  const useResend = Boolean(resendApiKey);
  const useSmtp = Boolean(host && Number.isFinite(port) && port > 0 && user && pass && !useResend);

  return {
    configured: useResend || useSmtp,
    provider: useResend ? ('resend' as const) : ('smtp' as const),
    resendApiKey,
    resendFrom,
    host,
    port,
    secure: port === 465,
    requireTLS: port === 587,
    user,
    pass,
    labEmail,
  };
}

// Simple in-memory rate limit: 10 orders per 15 minutes per IP
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
const RATE_WINDOW_MS = 15 * 60 * 1000;
const RATE_MAX_REQUESTS = 10;

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const current = rateBuckets.get(ip);
  if (!current || now > current.resetAt) {
    rateBuckets.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (current.count >= RATE_MAX_REQUESTS) {
    return false;
  }
  current.count += 1;
  return true;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_SINGLE_FILE_BYTES,
    files: MAX_FILES_PER_ORDER,
    fields: 20,
    fieldSize: 512 * 1024,
  },
  fileFilter: (_req, file, cb) => {
    if (file.fieldname === 'stlFiles') {
      if (hasAllowedExtension(file.originalname, STL_EXTENSIONS)) {
        cb(null, true);
      } else {
        cb(new Error('FORMAT_STL_INVALIDE'));
      }
      return;
    }
    if (file.fieldname === 'shadePhotos') {
      if (hasAllowedExtension(file.originalname, IMAGE_EXTENSIONS)) {
        cb(null, true);
      } else {
        cb(new Error('FORMAT_IMAGE_INVALIDE'));
      }
      return;
    }
    cb(new Error('CHAMP_FICHIER_INVALIDE'));
  },
});

interface EstimateItemInput {
  name: string;
  quantity: number;
  unitFormatted: string;
  subtotalFormatted: string;
}

function parseEstimateItems(raw: unknown): EstimateItemInput[] {
  if (typeof raw !== 'string' || !raw.trim()) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const safe: EstimateItemInput[] = [];
    for (const entry of parsed.slice(0, 60)) {
      if (!entry || typeof entry !== 'object') continue;
      const obj = entry as Record<string, unknown>;
      const name = typeof obj.name === 'string' ? obj.name.trim().slice(0, 140) : '';
      const quantity = Number(obj.quantity);
      const unitFormatted =
        typeof obj.unitFormatted === 'string' ? obj.unitFormatted.trim().slice(0, 32) : '';
      const subtotalFormatted =
        typeof obj.subtotalFormatted === 'string' ? obj.subtotalFormatted.trim().slice(0, 32) : '';
      if (name && Number.isInteger(quantity) && quantity > 0 && quantity <= 500) {
        safe.push({ name, quantity, unitFormatted, subtotalFormatted });
      }
    }
    return safe;
  } catch {
    return [];
  }
}

function parseTeeth(raw: unknown): string[] {
  if (typeof raw !== 'string' || !raw.trim()) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((t): t is string => typeof t === 'string' && /^\d{2}$/.test(t))
      .slice(0, 32);
  } catch {
    return [];
  }
}

function parseBridgeLinks(raw: unknown, selectedTeeth: string[]): string[] {
  if (typeof raw !== 'string' || !raw.trim()) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const safe = parsed
      .filter((item): item is string => typeof item === 'string' && /^\d{2}-\d{2}$/.test(item))
      .slice(0, 32);
    return pruneBridgeLinks(safe, selectedTeeth);
  } catch {
    return [];
  }
}

function parseRestorations(raw: unknown): OrderSlipRestoration[] {
  if (typeof raw !== 'string' || !raw.trim()) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const safe: OrderSlipRestoration[] = [];
    for (const entry of parsed.slice(0, 32)) {
      if (!entry || typeof entry !== 'object') continue;
      const obj = entry as Record<string, unknown>;
      const tooth = typeof obj.tooth === 'string' && /^\d{2}$/.test(obj.tooth) ? obj.tooth : '';
      const name = typeof obj.name === 'string' ? obj.name.trim().slice(0, 140) : '';
      if (tooth && name) {
        safe.push({ tooth, name });
      }
    }
    return safe;
  } catch {
    return [];
  }
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    const config = getEmailConfig();
    res.json({ ok: true, emailConfigured: config.configured });
  });

  app.post(
    '/api/orders',
    (req: Request, res: Response, next: NextFunction) => {
      const ip = req.ip || req.socket.remoteAddress || 'unknown';
      if (!checkRateLimit(ip)) {
        res.status(429).json({
          sent: false,
          error: 'Trop de demandes envoyées récemment. Veuillez patienter quelques minutes.',
        });
        return;
      }

      upload.fields([
        { name: 'stlFiles', maxCount: 10 },
        { name: 'shadePhotos', maxCount: 10 },
      ])(req, res, (err: unknown) => {
        if (err) {
          if (err instanceof multer.MulterError) {
            const msg =
              err.code === 'LIMIT_FILE_SIZE'
                ? 'Un fichier dépasse la taille maximale autorisée (20 Mo).'
                : err.code === 'LIMIT_FILE_COUNT'
                  ? `Maximum ${MAX_FILES_PER_ORDER} fichiers par commande.`
                  : 'Erreur lors de la réception des fichiers.';
            res.status(400).json({ sent: false, error: msg });
            return;
          }
          if (err instanceof Error && err.message === 'FORMAT_STL_INVALIDE') {
            res.status(400).json({
              sent: false,
              error: 'Format de fichier 3D non autorisé (.stl, .ply, .obj, .zip uniquement).',
            });
            return;
          }
          if (err instanceof Error && err.message === 'FORMAT_IMAGE_INVALIDE') {
            res.status(400).json({
              sent: false,
              error: 'Format d’image non autorisé (.jpg, .jpeg, .png, .webp, .heic uniquement).',
            });
            return;
          }
          res.status(400).json({ sent: false, error: 'Fichiers invalides.' });
          return;
        }
        next();
      });
    },
    async (req: Request, res: Response) => {
      try {
        const body = (req.body || {}) as Record<string, unknown>;
        const fullName = typeof body.fullName === 'string' ? body.fullName.trim().slice(0, 120) : '';
        const clinicName =
          typeof body.clinicName === 'string' ? body.clinicName.trim().slice(0, 140) : '';
        const patientName =
          typeof body.patientName === 'string' ? body.patientName.trim().slice(0, 120) : '';
        const phone = typeof body.phone === 'string' ? body.phone.trim().slice(0, 40) : '';
        const email = typeof body.email === 'string' ? body.email.trim().slice(0, 160) : '';
        const shadeCode =
          typeof body.shadeCode === 'string' ? body.shadeCode.trim().slice(0, 20) : '';
        const message = typeof body.message === 'string' ? body.message.trim().slice(0, 4000) : '';
        const requestTypeKey =
          typeof body.requestType === 'string' && body.requestType in REQUEST_TYPE_LABELS
            ? body.requestType
            : 'devis';
        const requestTypeLabel = REQUEST_TYPE_LABELS[requestTypeKey];
        const estimateTotalFormatted =
          typeof body.estimateTotalFormatted === 'string'
            ? body.estimateTotalFormatted.trim().slice(0, 32)
            : '';

        const now = new Date();
        const orderNumberRaw =
          typeof body.orderNumber === 'string' ? body.orderNumber.trim().slice(0, 32) : '';
        const orderNumber = /^DDL-[A-Z0-9-]{6,20}$/i.test(orderNumberRaw)
          ? orderNumberRaw.toUpperCase()
          : generateOrderNumber(now);
        const orderDateRaw =
          typeof body.orderDate === 'string' ? body.orderDate.trim().slice(0, 20) : '';
        const orderDate = /^\d{2}\/\d{2}\/\d{4}$/.test(orderDateRaw)
          ? orderDateRaw
          : formatFrenchDate(now);
        const deliveryDate = formatIsoDateToFrench(
          typeof body.deliveryDate === 'string' ? body.deliveryDate.slice(0, 20) : ''
        );
        const rawNotes = typeof body.rawNotes === 'string' ? body.rawNotes.trim().slice(0, 4000) : '';

        const teeth = parseTeeth(body.selectedTeeth);
        const bridgeLinks = parseBridgeLinks(body.bridgeLinks, teeth);
        const restorations = parseRestorations(body.restorations);
        const estimateItems = parseEstimateItems(body.estimateItems);

        if (fullName.length < 2) {
          res.status(400).json({ sent: false, error: 'Nom du praticien requis.' });
          return;
        }
        if (phone.replace(/\s+/g, '').length < 8) {
          res.status(400).json({ sent: false, error: 'Numéro de téléphone invalide.' });
          return;
        }
        if (email && !EMAIL_REGEX.test(email)) {
          res.status(400).json({ sent: false, error: 'Adresse e-mail invalide.' });
          return;
        }
        if (deliveryDate && isDeliveryDateBeforeOrderDate(deliveryDate, now)) {
          res.status(400).json({
            sent: false,
            error: 'La date de livraison ne peut pas être antérieure à la date du jour.',
          });
          return;
        }

        const filesMap = (req.files || {}) as Record<string, Express.Multer.File[]>;
        const stlFiles = filesMap.stlFiles || [];
        const shadePhotos = filesMap.shadePhotos || [];
        const usedFilenames = new Set<string>();
        const preparedStlFiles = stlFiles.map((f) => ({
          filename: makeUniqueFilename(f.originalname, usedFilenames),
          contentType: getAttachmentContentType(f.originalname, f.mimetype),
          buffer: f.buffer,
          size: f.size,
          kind: 'stl' as const,
        }));
        const preparedShadePhotos = shadePhotos.map((f) => ({
          filename: makeUniqueFilename(f.originalname, usedFilenames),
          contentType: getAttachmentContentType(f.originalname, f.mimetype),
          buffer: f.buffer,
          size: f.size,
          kind: 'photo' as const,
        }));
        const allFiles = [...preparedStlFiles, ...preparedShadePhotos];

        const totalBytes = allFiles.reduce((sum, f) => sum + f.size, 0);
        if (totalBytes > MAX_TOTAL_ATTACHMENT_BYTES) {
          res.status(400).json({
            sent: false,
            error:
              'La taille totale des pièces jointes dépasse 22 Mo. Envoyez-les par e-mail ou lien de transfert.',
          });
          return;
        }

        const emailConfig = getEmailConfig();
        if (!emailConfig.configured) {
          res.status(503).json({
            sent: false,
            configured: false,
            error:
              'L’envoi automatique par e-mail n’est pas encore configuré sur le serveur (variables SMTP_USER et SMTP_PASS manquantes).',
          });
          return;
        }

        const subject = sanitizeHeaderValue(
          `[Dekhil Dental Lab] ${orderNumber} — ${requestTypeLabel} — ${fullName}${patientName ? ` (${patientName})` : ''}`
        );

        const textLines: string[] = [
          `Nouvelle commande — Dekhil Dental Lab`,
          `Numéro de commande : ${orderNumber}`,
          `Date : ${orderDate}`,
          deliveryDate ? `Date de livraison estimée : ${deliveryDate}` : '',
          `Objet : ${requestTypeLabel}`,
          `Praticien : ${fullName}`,
          clinicName ? `Cabinet : ${clinicName}` : '',
          patientName ? `Patient : ${patientName}` : '',
          teeth.length > 0 ? `Dents concernées (FDI) : ${teeth.join(', ')} (${teeth.length})` : '',
          (() => {
            const groups = computeBridgeGroups(teeth, bridgeLinks);
            return groups.length > 0
              ? `Bridges : ${groups.map((g) => `${formatBridgeSpan(g)} (${g.length} éléments)`).join(' · ')}`
              : '';
          })(),
          shadeCode ? `Teinte VITA Lumin Vacuum : ${shadeCode}` : '',
          `Téléphone : ${phone}`,
          email ? `E-mail : ${email}` : '',
          '',
        ];

        if (preparedStlFiles.length > 0) {
          textLines.push('Fichiers STL / scans joints en pièce jointe :');
          for (const f of preparedStlFiles) {
            textLines.push(`- ${f.filename} (${formatBytes(f.size)})`);
          }
          textLines.push('');
        }

        if (preparedShadePhotos.length > 0) {
          textLines.push('Photos de teinte jointes en pièce jointe :');
          for (const f of preparedShadePhotos) {
            textLines.push(`- ${f.filename} (${formatBytes(f.size)})`);
          }
          textLines.push('');
        }

        if (estimateItems.length > 0) {
          textLines.push('Prestations sélectionnées :');
          for (const item of estimateItems) {
            textLines.push(
              `- ${item.quantity}x ${item.name} : ${item.subtotalFormatted || item.unitFormatted} DT`
            );
          }
          if (estimateTotalFormatted) {
            textLines.push(`Total indicatif : ${estimateTotalFormatted} DT`);
          }
          textLines.push('');
        }

        if (message) {
          textLines.push('Précisions cliniques / message :');
          textLines.push(message);
        }

        const textBody = textLines.filter((line, i, arr) => !(line === '' && arr[i - 1] === '')).join('\n');

        const slipData: OrderSlipData = {
          orderNumber,
          orderDate,
          deliveryDate: deliveryDate || undefined,
          requestTypeLabel,
          doctorName: fullName,
          clinicName: clinicName || undefined,
          phone,
          email: email || undefined,
          patientName: patientName || undefined,
          shadeCode: shadeCode || undefined,
          selectedTeeth: teeth,
          bridgeLinks: bridgeLinks.length > 0 ? bridgeLinks : undefined,
          restorations,
          estimateItems: estimateItems.length > 0 ? estimateItems : undefined,
          estimateTotalFormatted: estimateTotalFormatted || undefined,
          attachments:
            allFiles.length > 0
              ? allFiles.map((f) => ({
                  filename: f.filename,
                  sizeLabel: formatBytes(f.size),
                  kind: f.kind,
                }))
              : undefined,
          notes: rawNotes || (restorations.length === 0 ? message : '') || undefined,
        };

        const logoPath = path.resolve(__dirname, 'public/assets/aistudio/logo_92eeb121.png');
        const hasLogoFile = fs.existsSync(logoPath);
        const useInlineLogo = emailConfig.provider === 'smtp' && hasLogoFile;
        const htmlBody = buildOrderSlipEmailHtml(slipData, {
          logoCid: useInlineLogo ? 'dekhil-logo' : undefined,
        });

        if (emailConfig.provider === 'resend') {
          const resendPayload: Record<string, unknown> = {
            from: emailConfig.resendFrom,
            to: [emailConfig.labEmail],
            subject,
            text: textBody,
            html: htmlBody,
            attachments: allFiles.map((f) => ({
              filename: f.filename,
              content: f.buffer.toString('base64'),
              content_type: f.contentType,
            })),
          };
          if (email) {
            resendPayload.reply_to = sanitizeHeaderValue(email);
          }

          const resendResponse = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${emailConfig.resendApiKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(resendPayload),
          });

          if (!resendResponse.ok) {
            const errBody = (await resendResponse.json().catch(() => ({}))) as {
              message?: string;
              name?: string;
            };
            console.error('Resend API error:', {
              status: resendResponse.status,
              name: errBody?.name,
              message: errBody?.message,
            });
            res.status(502).json({
              sent: false,
              reason: resendResponse.status === 401 || resendResponse.status === 403 ? 'auth' : 'resend',
              error:
                errBody?.message ||
                'Resend a refusé l’envoi de l’e-mail. Vérifiez votre clé API Resend (RESEND_API_KEY / SMTP_PASS) et l’adresse expéditeur.',
            });
            return;
          }

          res.json({
            sent: true,
            recipient: emailConfig.labEmail,
            provider: 'resend',
            attachments: allFiles.map((f) => ({
              filename: f.filename,
              size: f.size,
              kind: f.kind,
            })),
          });
          return;
        }

        const transporter = nodemailer.createTransport({
          host: emailConfig.host,
          port: emailConfig.port,
          secure: emailConfig.secure,
          requireTLS: emailConfig.requireTLS,
          auth: {
            user: emailConfig.user,
            pass: emailConfig.pass,
          },
          connectionTimeout: 10000,
          greetingTimeout: 10000,
          socketTimeout: 15000,
        });

        const smtpAttachments: Array<{
          filename: string;
          content?: Buffer;
          path?: string;
          contentType?: string;
          cid?: string;
        }> = allFiles.map((f) => ({
          filename: f.filename,
          content: f.buffer,
          contentType: f.contentType,
        }));
        if (useInlineLogo) {
          smtpAttachments.push({
            filename: 'dekhil-logo.png',
            path: logoPath,
            contentType: 'image/png',
            cid: 'dekhil-logo',
          });
        }

        await transporter.sendMail({
          from: `"Dekhil Dental Lab Site" <${emailConfig.user}>`,
          to: emailConfig.labEmail,
          replyTo: email ? sanitizeHeaderValue(email) : undefined,
          subject,
          text: textBody,
          html: htmlBody,
          attachments: smtpAttachments,
        });

        res.json({
          sent: true,
          recipient: emailConfig.labEmail,
          provider: 'smtp',
          attachments: allFiles.map((f) => ({
            filename: f.filename,
            size: f.size,
            kind: f.kind,
          })),
        });
      } catch (err) {
        const mailErr = err as { code?: string; responseCode?: number; command?: string; message?: string };
        const code = String(mailErr?.code || '');
        const responseCode = Number(mailErr?.responseCode || 0);
        console.error('Order email sending failed:', {
          code,
          responseCode,
          command: mailErr?.command,
        });

        let userMessage =
          'Impossible d’envoyer l’e-mail automatiquement pour le moment. Vous pouvez utiliser l’envoi direct par Gmail, WhatsApp ou e-mail.';
        let reason = 'unknown';

        if (code === 'EAUTH' || responseCode === 535 || responseCode === 534) {
          reason = 'auth';
          const currentCfg = getEmailConfig();
          const isGmail = currentCfg.host.toLowerCase().includes('gmail.com');
          userMessage =
            isGmail && currentCfg.pass.length !== 16
              ? `Authentification Gmail refusée : votre secret SMTP_PASS contient ${currentCfg.pass.length} caractères au lieu des 16 lettres d’un mot de passe d’application Google. Créez-en un sur myaccount.google.com/apppasswords et remplacez SMTP_PASS.`
              : 'Authentification Gmail refusée : vérifiez que SMTP_USER est votre adresse Gmail complète et que SMTP_PASS est un mot de passe d’application Google valide (16 lettres, validation en deux étapes activée).';
        } else if (
          code === 'ECONNECTION' ||
          code === 'ETIMEDOUT' ||
          code === 'ENOTFOUND' ||
          code === 'EDNS' ||
          code === 'ESOCKET'
        ) {
          reason = 'network';
          userMessage =
            'Connexion au serveur SMTP impossible : vérifiez SMTP_HOST (smtp.gmail.com) et SMTP_PORT (465 ou 587).';
        } else if (code === 'EENVELOPE' || code === 'EMESSAGE' || responseCode === 550) {
          reason = 'envelope';
          userMessage =
            'Adresse expéditeur ou destinataire invalide : vérifiez les secrets SMTP_USER et LAB_EMAIL.';
        }

        res.status(502).json({
          sent: false,
          reason,
          error: userMessage,
        });
      }
    }
  );

  app.post('/api/orders/notify-received', async (req: Request, res: Response) => {
    try {
      const admin = await verifyAdminIdToken(req.headers.authorization);
      if (!admin) {
        res.status(401).json({ sent: false, error: 'Authentification administrateur requise.' });
        return;
      }

      if (!checkNotifyRateLimit(admin.uid)) {
        res.status(429).json({
          sent: false,
          error: 'Trop de notifications envoyées récemment. Veuillez patienter.',
        });
        return;
      }

      const body = (req.body || {}) as Record<string, unknown>;
      const orderId = typeof body.orderId === 'string' ? body.orderId.trim().slice(0, 128) : '';
      const doctorEmail =
        typeof body.doctorEmail === 'string' ? body.doctorEmail.trim().slice(0, 160) : '';
      const doctorName =
        typeof body.doctorName === 'string' ? body.doctorName.trim().slice(0, 120) : '';
      const patientName =
        typeof body.patientName === 'string' ? body.patientName.trim().slice(0, 120) : '';
      const requestTypeLabel =
        typeof body.requestTypeLabel === 'string'
          ? body.requestTypeLabel.trim().slice(0, 120)
          : '';
      const orderDate =
        typeof body.orderDate === 'string' ? body.orderDate.trim().slice(0, 32) : '';
      const shadeCode =
        typeof body.shadeCode === 'string' ? body.shadeCode.trim().slice(0, 20) : '';
      const selectedTeeth = Array.isArray(body.selectedTeeth)
        ? body.selectedTeeth
            .filter((t): t is string => typeof t === 'string' && /^\d{2}$/.test(t))
            .slice(0, 32)
        : [];

      if (!orderId || !/^[a-zA-Z0-9_-]{1,128}$/.test(orderId)) {
        res.status(400).json({ sent: false, error: 'Identifiant de commande invalide.' });
        return;
      }
      if (!EMAIL_REGEX.test(doctorEmail)) {
        res.status(400).json({
          sent: false,
          error: 'Aucune adresse e-mail valide trouvée pour ce praticien.',
        });
        return;
      }
      if (!doctorName) {
        res.status(400).json({ sent: false, error: 'Nom du praticien requis.' });
        return;
      }

      if (notifiedOrderIds.has(orderId)) {
        res.json({ sent: true, alreadyNotified: true });
        return;
      }

      const emailConfig = getEmailConfig();
      if (!emailConfig.configured) {
        res.status(503).json({
          sent: false,
          configured: false,
          error:
            'Statut mis à jour en Reçu, mais l’envoi automatique d’e-mail n’est pas configuré sur le serveur (variables SMTP_USER/SMTP_PASS ou RESEND_API_KEY manquantes).',
        });
        return;
      }

      const { subject, text, html } = buildOrderReceivedDoctorEmail({
        orderId,
        doctorName,
        patientName: patientName || undefined,
        requestTypeLabel: requestTypeLabel || undefined,
        orderDate: orderDate || undefined,
        selectedTeeth,
        shadeCode: shadeCode || undefined,
      });

      if (emailConfig.provider === 'resend') {
        const resendResponse = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${emailConfig.resendApiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: emailConfig.resendFrom,
            to: [sanitizeHeaderValue(doctorEmail, 160)],
            reply_to: emailConfig.labEmail,
            subject,
            text,
            html,
          }),
        });

        if (!resendResponse.ok) {
          const errBody = (await resendResponse.json().catch(() => ({}))) as { message?: string };
          console.error('Resend doctor receipt notification failed:', {
            status: resendResponse.status,
            message: errBody?.message,
          });
          res.status(502).json({
            sent: false,
            error:
              errBody?.message ||
              'Le statut est passé à Reçu, mais Resend a refusé l’envoi de l’e-mail au praticien.',
          });
          return;
        }

        notifiedOrderIds.add(orderId);
        res.json({ sent: true, recipient: doctorEmail, provider: 'resend' });
        return;
      }

      const transporter = nodemailer.createTransport({
        host: emailConfig.host,
        port: emailConfig.port,
        secure: emailConfig.secure,
        requireTLS: emailConfig.requireTLS,
        auth: {
          user: emailConfig.user,
          pass: emailConfig.pass,
        },
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 15000,
      });

      await transporter.sendMail({
        from: `"Dekhil Dental Lab" <${emailConfig.user}>`,
        to: sanitizeHeaderValue(doctorEmail, 160),
        replyTo: emailConfig.labEmail,
        subject,
        text,
        html,
      });

      notifiedOrderIds.add(orderId);
      res.json({ sent: true, recipient: doctorEmail, provider: 'smtp' });
    } catch (err) {
      console.error('Doctor receipt notification error:', err instanceof Error ? err.message : err);
      res.status(502).json({
        sent: false,
        error:
          'Le statut est passé à Reçu, mais l’e-mail de confirmation n’a pas pu être envoyé au praticien.',
      });
    }
  });

  // Return JSON 404 for unknown API paths
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'Route API introuvable.' });
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Dekhil Dental Lab server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
