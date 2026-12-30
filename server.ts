import 'dotenv/config';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import multer from 'multer';
import nodemailer from 'nodemailer';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const DEFAULT_LAB_EMAIL = 'labodekhil@gmail.com';
const MAX_TOTAL_ATTACHMENT_BYTES = 22 * 1024 * 1024; // 22 MB safe margin for Gmail
const MAX_SINGLE_FILE_BYTES = 20 * 1024 * 1024;
const MAX_FILES_PER_ORDER = 15;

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

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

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

        const teeth = parseTeeth(body.selectedTeeth);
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
          `[Dekhil Dental Lab] ${requestTypeLabel} — ${fullName}${patientName ? ` (${patientName})` : ''}`
        );

        const textLines: string[] = [
          `Nouvelle commande — Dekhil Dental Lab`,
          `Objet : ${requestTypeLabel}`,
          `Praticien : ${fullName}`,
          clinicName ? `Cabinet : ${clinicName}` : '',
          patientName ? `Patient : ${patientName}` : '',
          teeth.length > 0 ? `Dents concernées (FDI) : ${teeth.join(', ')} (${teeth.length})` : '',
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

        const detailRows: Array<[string, string]> = [
          ['Objet', requestTypeLabel],
          ['Praticien', fullName],
        ];
        if (clinicName) detailRows.push(['Cabinet / Clinique', clinicName]);
        if (patientName) detailRows.push(['Patient', patientName]);
        if (teeth.length > 0) {
          detailRows.push(['Dents concernées (FDI)', `${teeth.join(', ')} (${teeth.length})`]);
        }
        if (shadeCode) detailRows.push(['Teinte VITA Lumin Vacuum', shadeCode]);
        detailRows.push(['Téléphone', phone]);
        if (email) detailRows.push(['E-mail', email]);

        const rowsHtml = detailRows
          .map(
            ([label, value]) =>
              `<tr>
                <td style="padding:8px 12px;border-bottom:1px solid #e5ecf2;color:#4a5d70;font-weight:600;width:210px;vertical-align:top;">${escapeHtml(label)}</td>
                <td style="padding:8px 12px;border-bottom:1px solid #e5ecf2;color:#082a4e;">${escapeHtml(value)}</td>
              </tr>`
          )
          .join('');

        const estimateHtml =
          estimateItems.length > 0
            ? `<div style="margin-top:20px;">
                <h3 style="margin:0 0 8px;font-size:15px;color:#082a4e;">Estimation de devis</h3>
                <table style="width:100%;border-collapse:collapse;border:1px solid #dce5ec;font-size:13px;">
                  <thead>
                    <tr style="background:#082a4e;color:#ffffff;">
                      <th style="text-align:left;padding:8px 10px;">Prestation</th>
                      <th style="text-align:center;padding:8px 10px;">Qté</th>
                      <th style="text-align:right;padding:8px 10px;">Montant</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${estimateItems
                      .map(
                        (item) => `<tr>
                          <td style="padding:7px 10px;border-bottom:1px solid #ebf1f5;color:#152536;">${escapeHtml(item.name)}</td>
                          <td style="padding:7px 10px;border-bottom:1px solid #ebf1f5;text-align:center;font-family:monospace;">${item.quantity}</td>
                          <td style="padding:7px 10px;border-bottom:1px solid #ebf1f5;text-align:right;font-family:monospace;color:#1f8286;font-weight:600;">${escapeHtml(item.subtotalFormatted)} DT</td>
                        </tr>`
                      )
                      .join('')}
                  </tbody>
                </table>
                ${
                  estimateTotalFormatted
                    ? `<p style="margin:8px 0 0;text-align:right;font-size:15px;color:#082a4e;"><strong>Total indicatif : ${escapeHtml(estimateTotalFormatted)} DT</strong></p>`
                    : ''
                }
              </div>`
            : '';

        const renderFileSection = (heading: string, items: typeof allFiles) =>
          items.length > 0
            ? `<div style="margin-top:12px;">
                <p style="margin:0 0 6px;font-size:13px;font-weight:600;color:#1f8286;">${escapeHtml(heading)} (${items.length})</p>
                <ul style="margin:0;padding-left:18px;font-size:13px;color:#4a5d70;">
                  ${items
                    .map(
                      (f) =>
                        `<li style="margin-bottom:4px;">${escapeHtml(f.filename)} (${formatBytes(f.size)})</li>`
                    )
                    .join('')}
                </ul>
              </div>`
            : '';

        const filesHtml =
          allFiles.length > 0
            ? `<div style="margin-top:20px;">
                <h3 style="margin:0 0 4px;font-size:15px;color:#082a4e;">Pièces jointes incluses dans cet e-mail (${allFiles.length})</h3>
                ${renderFileSection('Fichiers d’empreinte numérique (STL)', preparedStlFiles)}
                ${renderFileSection('Photos de teinte', preparedShadePhotos)}
              </div>`
            : '';

        const messageHtml = message
          ? `<div style="margin-top:20px;padding:12px 14px;background:#f4f7f9;border:1px solid #dce5ec;border-radius:6px;">
              <h3 style="margin:0 0 6px;font-size:14px;color:#082a4e;">Précisions cliniques / message</h3>
              <p style="margin:0;font-size:14px;line-height:1.5;color:#152536;white-space:pre-line;">${escapeHtml(message)}</p>
            </div>`
          : '';

        const htmlBody = `<!doctype html>
<html lang="fr">
  <body style="margin:0;padding:20px;background:#f4f7f9;font-family:Arial,Helvetica,sans-serif;">
    <div style="max-width:640px;margin:0 auto;background:#ffffff;border:1px solid #dce5ec;border-radius:10px;overflow:hidden;">
      <div style="background:#082a4e;padding:20px 24px;color:#ffffff;">
        <h1 style="margin:0;font-size:19px;">Dekhil Dental Lab</h1>
        <p style="margin:4px 0 0;font-size:13px;color:#5cd0d5;">Nouvelle fiche de commande reçue depuis le site web</p>
      </div>
      <div style="padding:20px 24px;">
        <table style="width:100%;border-collapse:collapse;font-size:14px;">
          ${rowsHtml}
        </table>
        ${estimateHtml}
        ${filesHtml}
        ${messageHtml}
      </div>
      <div style="padding:14px 24px;background:#f4f7f9;border-top:1px solid #dce5ec;font-size:12px;color:#66798c;">
        Dekhil Dental Lab · 2 Rue Amman – Hammam-Sousse, 4011 Sousse · 52 045 055
      </div>
    </div>
  </body>
</html>`;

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

        await transporter.sendMail({
          from: `"Dekhil Dental Lab Site" <${emailConfig.user}>`,
          to: emailConfig.labEmail,
          replyTo: email ? sanitizeHeaderValue(email) : undefined,
          subject,
          text: textBody,
          html: htmlBody,
          attachments: allFiles.map((f) => ({
            filename: f.filename,
            content: f.buffer,
            contentType: f.contentType,
          })),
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
