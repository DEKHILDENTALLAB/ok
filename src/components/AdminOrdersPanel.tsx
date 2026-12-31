import { type FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  Calendar,
  Download,
  Eye,
  FileSpreadsheet,
  FilterX,
  Loader2,
  Lock,
  LogOut,
  Mail,
  Paperclip,
  Phone,
  Printer,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  UserRound,
  X,
} from 'lucide-react';
import {
  type DocumentData,
  type QueryDocumentSnapshot,
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  startAfter,
  updateDoc,
} from 'firebase/firestore';
import {
  ADMIN_EMAILS,
  type DoctorProfile,
  type SavedOrderSummary,
  mapAuthErrorMessage,
  useAuth,
} from '../context/AuthContext';
import { LAB_INFO } from '../data/catalog';
import { OperationType, db, logFirestoreError } from '../lib/firebase';
import {
  buildOrderSlipFromSavedOrder,
  readCachedOrderSlip,
} from '../utils/orderSlip';
import {
  downloadPrintableOrderSlipHtml,
  isRunningInIframe,
  printOrderSlip11x15,
} from '../utils/printOrderSlip';
import { OrderSlipCard } from './OrderSlipCard';

interface AdminOrdersPanelProps {
  onBackToSite: () => void;
}

type DatePreset = 'all' | 'today' | '7d' | '30d' | 'month' | 'custom';
type SortOption = 'date-desc' | 'date-asc' | 'dentist-asc' | 'total-desc';

const REQUEST_LABELS: Record<SavedOrderSummary['requestType'], string> = {
  decouverte: 'Offre découverte',
  devis: 'Devis',
  empreinte: 'Empreinte',
  reparation: 'Réparation',
  renseignement: 'Renseignement',
};

function getOrderStatusLabel(status: SavedOrderSummary['deliveryStatus']): string {
  if (status === 'recu') return 'Reçu';
  if (status === 'envoye') return 'Envoyé';
  return 'Manuel';
}

function getOrderStatusBadgeClass(status: SavedOrderSummary['deliveryStatus']): string {
  if (status === 'recu') return 'bg-[#E4F6F7] text-[#082A4E] border border-[#3BB0B5]/50';
  if (status === 'envoye') return 'bg-emerald-50 text-emerald-700';
  return 'bg-[#F4F7F9] text-[#4A5D70]';
}

const PAGE_SIZE = 100;
const VIEWED_ORDERS_KEY_PREFIX = 'dekhil-admin-viewed-orders-v1';

function getViewedOrdersStorageKey(isDemoMode: boolean, userId?: string): string {
  if (isDemoMode) return `${VIEWED_ORDERS_KEY_PREFIX}:demo`;
  return userId ? `${VIEWED_ORDERS_KEY_PREFIX}:${userId}` : `${VIEWED_ORDERS_KEY_PREFIX}:anon`;
}

function readViewedOrderIds(storageKey: string): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((id): id is string => typeof id === 'string'));
  } catch {
    return new Set();
  }
}

function writeViewedOrderIds(storageKey: string, ids: Set<string>): void {
  if (typeof window === 'undefined') return;
  try {
    const entries = Array.from(ids);
    const trimmed = entries.length > 500 ? entries.slice(entries.length - 500) : entries;
    window.localStorage.setItem(storageKey, JSON.stringify(trimmed));
  } catch {
    // Ignore storage quota errors
  }
}

const DEMO_PROFILES: Record<string, DoctorProfile> = {
  'demo-dr-a': {
    uid: 'demo-dr-a',
    email: 'dr.exemple.a@cabinet-demo.example',
    fullName: 'Dr. Exemple A',
    clinicName: 'Cabinet Dentaire Démo — Centre',
    phone: '+216 00 100 001',
  },
  'demo-dr-b': {
    uid: 'demo-dr-b',
    email: 'dr.exemple.b@sourire-demo.example',
    fullName: 'Dr. Exemple B',
    clinicName: 'Centre Sourire Démo',
    phone: '+216 00 100 002',
  },
  'demo-dr-c': {
    uid: 'demo-dr-c',
    email: 'dr.exemple.c@azur-demo.example',
    fullName: 'Dr. Exemple C',
    clinicName: 'Clinique Azur Démo',
    phone: '+216 00 100 003',
  },
  'demo-dr-d': {
    uid: 'demo-dr-d',
    email: 'dr.exemple.d@atlas-demo.example',
    fullName: 'Dr. Exemple D',
    clinicName: 'Cabinet Atlas Démo',
    phone: '+216 00 100 004',
  },
};

function createDemoOrders(): SavedOrderSummary[] {
  const now = Date.now();
  const hour = 60 * 60 * 1000;
  const day = 24 * hour;
  return [
    {
      id: 'DEMO-2026-0101',
      ownerId: 'demo-dr-a',
      doctorName: 'Dr. Exemple A',
      clinicName: 'Cabinet Dentaire Démo — Centre',
      patientName: 'Patient démo 01',
      requestType: 'empreinte',
      selectedTeeth: ['11', '12', '21', '22'],
      shadeCode: 'A1',
      estimateSummary: '4 × Facette E.max stratifiée (bloc incisif supérieur)',
      estimateTotalDisplay: '1 120',
      attachmentNames: ['scan_patient_demo_01_sup.stl', 'photo_teinte_A1.jpg'],
      deliveryStatus: 'envoye',
      createdAtMs: now - 2 * hour,
    },
    {
      id: 'DEMO-2026-0102',
      ownerId: 'demo-dr-b',
      doctorName: 'Dr. Exemple B',
      clinicName: 'Centre Sourire Démo',
      patientName: 'Patient démo 02',
      requestType: 'devis',
      selectedTeeth: ['36', '37', '38'],
      shadeCode: 'A2',
      estimateSummary: 'Bridge zircone multicouche 3 éléments sur dents naturelles',
      estimateTotalDisplay: '690',
      attachmentNames: ['empreinte_mandibulaire_demo.stl'],
      deliveryStatus: 'envoye',
      createdAtMs: now - 5 * hour,
    },
    {
      id: 'DEMO-2026-0103',
      ownerId: 'demo-dr-c',
      doctorName: 'Dr. Exemple C',
      clinicName: 'Clinique Azur Démo',
      patientName: 'Patient démo 03',
      requestType: 'decouverte',
      selectedTeeth: ['14', '15', '16'],
      shadeCode: '1M2',
      estimateSummary: 'Couronne sur implant zircone transvissée + guide chirurgical',
      estimateTotalDisplay: '540',
      attachmentNames: ['cbct_demo_03.stl', 'scan_intraoral_demo_03.stl'],
      deliveryStatus: 'envoye',
      createdAtMs: now - 2 * day,
    },
    {
      id: 'DEMO-2026-0104',
      ownerId: 'demo-dr-a',
      doctorName: 'Dr. Exemple A',
      clinicName: 'Cabinet Dentaire Démo — Centre',
      patientName: 'Patient démo 04',
      requestType: 'reparation',
      selectedTeeth: ['44', '45'],
      shadeCode: 'A3',
      estimateSummary: 'Réparation prothèse partielle résine + ajout 2 dents',
      estimateTotalDisplay: '145',
      attachmentNames: ['photo_fracture_demo.jpg'],
      deliveryStatus: 'manuel',
      createdAtMs: now - 4 * day,
    },
    {
      id: 'DEMO-2026-0105',
      ownerId: 'demo-dr-d',
      doctorName: 'Dr. Exemple D',
      clinicName: 'Cabinet Atlas Démo',
      patientName: 'Patient démo 05',
      requestType: 'empreinte',
      selectedTeeth: ['13', '23'],
      shadeCode: 'B1',
      estimateSummary: '2 × Couronne zircone cosmétique (morphologie canine)',
      estimateTotalDisplay: '480',
      attachmentNames: ['arcade_max_demo_05.stl'],
      deliveryStatus: 'envoye',
      createdAtMs: now - 9 * day,
    },
    {
      id: 'DEMO-2026-0106',
      ownerId: 'demo-dr-b',
      doctorName: 'Dr. Exemple B',
      clinicName: 'Centre Sourire Démo',
      patientName: 'Patient démo 06',
      requestType: 'renseignement',
      selectedTeeth: [],
      shadeCode: undefined,
      estimateSummary: 'Demande de délai pour une arcade complète All-on-4 provisoire',
      estimateTotalDisplay: undefined,
      attachmentNames: [],
      deliveryStatus: 'manuel',
      createdAtMs: now - 16 * day,
    },
    {
      id: 'DEMO-2026-0107',
      ownerId: 'demo-dr-c',
      doctorName: 'Dr. Exemple C',
      clinicName: 'Clinique Azur Démo',
      patientName: 'Patient démo 07',
      requestType: 'devis',
      selectedTeeth: ['24', '25', '26', '27'],
      shadeCode: 'A2',
      estimateSummary: 'Inlay-onlay E.max (×2) et couronnes zircone postérieures (×2)',
      estimateTotalDisplay: '860',
      attachmentNames: ['scan_hemi_arcade_demo.stl'],
      deliveryStatus: 'envoye',
      createdAtMs: now - 25 * day,
    },
  ];
}

function toLocalDateInput(ms: number): string {
  const d = new Date(ms);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseLocalDateStart(dateStr: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d, 0, 0, 0, 0).getTime();
}

function parseLocalDateEnd(dateStr: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d, 23, 59, 59, 999).getTime();
}

function parseEstimateAmount(raw?: string): number {
  if (!raw) return 0;
  const normalized = raw.replace(/\s+/g, '').replace(/,/g, '.').replace(/[^\d.]/g, '');
  const value = Number.parseFloat(normalized);
  return Number.isFinite(value) && value > 0 ? value : 0;
}

function formatDtAmount(amount: number): string {
  return amount.toLocaleString('fr-FR', {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
}

function sanitizeCsvCell(value: string): string {
  const trimmed = value.replace(/\r?\n/g, ' ').trim();
  const safe = /^[=+\-@\t\r]/.test(trimmed) ? `'${trimmed}` : trimmed;
  return `"${safe.replace(/"/g, '""')}"`;
}

function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function mapOrderDoc(docSnap: QueryDocumentSnapshot<DocumentData>): SavedOrderSummary {
  const data = docSnap.data() as Record<string, unknown>;
  const ts = data.createdAt as { toMillis?: () => number } | undefined;
  return {
    id: docSnap.id,
    ownerId: typeof data.ownerId === 'string' ? data.ownerId : undefined,
    doctorName: String(data.doctorName || '').trim() || 'Praticien',
    clinicName: typeof data.clinicName === 'string' ? data.clinicName : undefined,
    patientName: typeof data.patientName === 'string' ? data.patientName : undefined,
    requestType: (data.requestType as SavedOrderSummary['requestType']) || 'devis',
    selectedTeeth: Array.isArray(data.selectedTeeth)
      ? data.selectedTeeth.filter((t): t is string => typeof t === 'string')
      : [],
    shadeCode: typeof data.shadeCode === 'string' ? data.shadeCode : undefined,
    estimateSummary: typeof data.estimateSummary === 'string' ? data.estimateSummary : undefined,
    estimateTotalDisplay:
      typeof data.estimateTotalDisplay === 'string' ? data.estimateTotalDisplay : undefined,
    attachmentNames: Array.isArray(data.attachmentNames)
      ? data.attachmentNames.filter((t): t is string => typeof t === 'string')
      : [],
    deliveryStatus:
      data.deliveryStatus === 'recu'
        ? 'recu'
        : data.deliveryStatus === 'envoye'
          ? 'envoye'
          : 'manuel',
    createdAtMs: ts?.toMillis ? ts.toMillis() : Date.now(),
  };
}

export function AdminOrdersPanel({ onBackToSite }: AdminOrdersPanelProps) {
  const {
    authReady,
    user,
    isAdmin,
    checkingAdmin,
    signInWithEmail,
    signInWithGoogle,
    refreshUser,
    logout,
  } = useAuth();

  // Admin login form state (when signed out)
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [recheckBusy, setRecheckBusy] = useState(false);

  // Read-only UI preview mode (synthetic demo data only, never reads Firestore)
  const [previewMode, setPreviewMode] = useState(false);
  const demoOrders = useMemo(() => createDemoOrders(), []);

  // Orders & doctor directory state
  const [orders, setOrders] = useState<SavedOrderSummary[]>([]);
  const [doctorProfiles, setDoctorProfiles] = useState<Record<string, DoctorProfile>>({});
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [lastDoc, setLastDoc] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [fetchError, setFetchError] = useState<{
    message: string;
    isPermissionDenied: boolean;
  } | null>(null);

  const isDemoMode = previewMode && !(user && isAdmin);
  const [demoStatusOverrides, setDemoStatusOverrides] = useState<Record<string, 'recu'>>({});
  const activeOrders = useMemo(() => {
    if (!isDemoMode) return orders;
    return demoOrders.map((ord) =>
      demoStatusOverrides[ord.id] ? { ...ord, deliveryStatus: demoStatusOverrides[ord.id] } : ord
    );
  }, [isDemoMode, orders, demoOrders, demoStatusOverrides]);
  const activeDoctorProfiles = isDemoMode ? DEMO_PROFILES : doctorProfiles;

  // Filter & sort state
  const [selectedDentist, setSelectedDentist] = useState<string>('all');
  const [datePreset, setDatePreset] = useState<DatePreset>('all');
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');
  const [requestFilter, setRequestFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<SortOption>('date-desc');

  // Detail modal, viewed tracking, receipt notification & printing state
  const [activeOrder, setActiveOrder] = useState<SavedOrderSummary | null>(null);
  const [receiptNotice, setReceiptNotice] = useState<{
    tone: 'success' | 'info' | 'warning';
    text: string;
  } | null>(null);
  const [printPortalTarget, setPrintPortalTarget] = useState<HTMLElement | null>(null);
  const [showIframePrintHint, setShowIframePrintHint] = useState(false);

  const viewedStorageKey = getViewedOrdersStorageKey(isDemoMode, user?.uid);
  const [viewedOrderIds, setViewedOrderIds] = useState<Set<string>>(() =>
    readViewedOrderIds(viewedStorageKey)
  );

  useEffect(() => {
    setViewedOrderIds(readViewedOrderIds(viewedStorageKey));
  }, [viewedStorageKey]);

  const markOrderViewed = useCallback(
    (orderId: string) => {
      setViewedOrderIds((prev) => {
        if (prev.has(orderId)) return prev;
        const next = new Set(prev);
        next.add(orderId);
        writeViewedOrderIds(viewedStorageKey, next);
        return next;
      });
    },
    [viewedStorageKey]
  );

  const markOrderReceivedAndNotify = useCallback(
    async (ord: SavedOrderSummary) => {
      if (isDemoMode) {
        setDemoStatusOverrides((prev) => ({ ...prev, [ord.id]: 'recu' }));
        setActiveOrder((prev) =>
          prev && prev.id === ord.id ? { ...prev, deliveryStatus: 'recu' } : prev
        );
        setReceiptNotice({
          tone: 'info',
          text: 'Mode aperçu : statut passé de Envoyé à Reçu (en mode réel, un e-mail est envoyé automatiquement au médecin).',
        });
        return;
      }

      if (!user || !isAdmin) return;

      // Persist Envoyé -> Reçu in Firestore
      try {
        await updateDoc(doc(db, 'orders', ord.id), { deliveryStatus: 'recu' });
        setOrders((prev) =>
          prev.map((item) => (item.id === ord.id ? { ...item, deliveryStatus: 'recu' } : item))
        );
        setActiveOrder((prev) =>
          prev && prev.id === ord.id ? { ...prev, deliveryStatus: 'recu' } : prev
        );
      } catch (err) {
        logFirestoreError(err, OperationType.UPDATE, `orders/${ord.id}`);
        setReceiptNotice({
          tone: 'warning',
          text: 'Impossible de mettre à jour le statut en « Reçu » pour le moment. Vérifiez votre connexion ou vos droits administrateur.',
        });
        return;
      }

      // Look up doctor email from directory or cached slip
      const docProfile = ord.ownerId ? doctorProfiles[ord.ownerId] : undefined;
      const doctorEmail = (
        docProfile?.email ||
        readCachedOrderSlip(ord.id)?.email ||
        ''
      ).trim();

      if (!doctorEmail) {
        setReceiptNotice({
          tone: 'warning',
          text: 'Statut mis à jour : Reçu. Aucune adresse e-mail n’est associée à ce praticien pour envoyer la notification.',
        });
        return;
      }

      setReceiptNotice({
        tone: 'info',
        text: `Statut mis à jour : Reçu. Envoi de la confirmation à ${doctorEmail}…`,
      });

      try {
        const idToken = await user.getIdToken();
        const resp = await fetch('/api/orders/notify-received', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            orderId: ord.id,
            doctorEmail,
            doctorName: ord.doctorName || docProfile?.fullName || 'Docteur',
            patientName: ord.patientName || undefined,
            requestTypeLabel: REQUEST_LABELS[ord.requestType] || ord.requestType,
            orderDate: new Date(ord.createdAtMs).toLocaleDateString('fr-FR'),
            selectedTeeth: ord.selectedTeeth,
            shadeCode: ord.shadeCode || undefined,
          }),
        });

        const payload = (await resp.json().catch(() => ({}))) as {
          sent?: boolean;
          alreadyNotified?: boolean;
          error?: string;
        };

        if (!resp.ok || !payload.sent) {
          setReceiptNotice({
            tone: 'warning',
            text:
              payload.error ||
              'Statut mis à jour : Reçu, mais l’e-mail de confirmation n’a pas pu être envoyé au praticien.',
          });
          return;
        }

        setReceiptNotice({
          tone: 'success',
          text: payload.alreadyNotified
            ? `Statut : Reçu — e-mail de confirmation déjà envoyé à ${doctorEmail}.`
            : `Statut passé à Reçu — e-mail de confirmation envoyé à ${doctorEmail}.`,
        });
      } catch {
        setReceiptNotice({
          tone: 'warning',
          text: 'Statut mis à jour : Reçu, mais une erreur réseau a empêché l’envoi de l’e-mail au praticien.',
        });
      }
    },
    [isDemoMode, user, isAdmin, doctorProfiles]
  );

  const handleOpenOrder = useCallback(
    (ord: SavedOrderSummary) => {
      markOrderViewed(ord.id);
      setReceiptNotice(null);
      setActiveOrder(ord);
      if (ord.deliveryStatus === 'envoye') {
        void markOrderReceivedAndNotify(ord);
      }
    },
    [markOrderViewed, markOrderReceivedAndNotify]
  );

  useEffect(() => {
    if (typeof document === 'undefined') return;
    let node = document.getElementById('ddl-print-portal');
    if (!node) {
      node = document.createElement('div');
      node.id = 'ddl-print-portal';
      document.body.appendChild(node);
    } else {
      node.style.removeProperty('display');
    }
    setPrintPortalTarget(node);
    const handleBeforePrint = () => {
      if (node && node.querySelector('[data-testid="order-slip-print"]')) {
        document.body.classList.add('printing-order-slip');
      }
    };
    const handleAfterPrint = () => {
      document.body.classList.remove('printing-order-slip');
    };
    window.addEventListener('beforeprint', handleBeforePrint);
    window.addEventListener('afterprint', handleAfterPrint);
    return () => {
      window.removeEventListener('beforeprint', handleBeforePrint);
      window.removeEventListener('afterprint', handleAfterPrint);
      document.body.classList.remove('printing-order-slip');
    };
  }, []);

  useEffect(() => {
    if (!activeOrder) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveOrder(null);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [activeOrder]);

  const loadDoctorProfiles = useCallback(async () => {
    try {
      const snap = await getDocs(query(collection(db, 'users'), limit(200)));
      const map: Record<string, DoctorProfile> = {};
      for (const d of snap.docs) {
        const data = d.data() as Record<string, unknown>;
        map[d.id] = {
          uid: d.id,
          email: String(data.email || ''),
          fullName: String(data.fullName || ''),
          clinicName: typeof data.clinicName === 'string' ? data.clinicName : '',
          phone: typeof data.phone === 'string' ? data.phone : '',
        };
      }
      setDoctorProfiles(map);
    } catch (err) {
      // Non-blocking: orders remain viewable even if /users listing is denied
      logFirestoreError(err, OperationType.LIST, 'users');
    }
  }, []);

  const loadOrdersPage = useCallback(
    async (mode: 'reset' | 'more') => {
      if (mode === 'more') {
        if (!lastDoc || loadingMore) return;
        setLoadingMore(true);
      } else {
        setLoading(true);
        setFetchError(null);
      }

      const path = 'orders';
      try {
        const baseConstraints = [orderBy('createdAt', 'desc'), limit(PAGE_SIZE)];
        const q =
          mode === 'more' && lastDoc
            ? query(collection(db, path), orderBy('createdAt', 'desc'), startAfter(lastDoc), limit(PAGE_SIZE))
            : query(collection(db, path), ...baseConstraints);

        const snap = await getDocs(q);
        const mapped = snap.docs.map(mapOrderDoc);

        setOrders((prev) => {
          if (mode === 'reset') return mapped;
          const seen = new Set(prev.map((o) => o.id));
          const merged = [...prev];
          for (const item of mapped) {
            if (!seen.has(item.id)) merged.push(item);
          }
          return merged;
        });

        setLastDoc(snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null);
        setHasMore(snap.docs.length === PAGE_SIZE);
      } catch (err) {
        const errInfo = logFirestoreError(err, OperationType.LIST, path);
        const denied =
          errInfo.error.toLowerCase().includes('permission') ||
          errInfo.error.toLowerCase().includes('insufficient');
        setFetchError({
          isPermissionDenied: denied,
          message: denied
            ? 'Accès refusé par les règles de sécurité Firestore. Assurez-vous que le fichier firestore.rules mis à jour est bien publié dans la console Firebase et que votre adresse e-mail administrateur est vérifiée.'
            : 'Impossible de charger les commandes pour le moment. Vérifiez votre connexion puis réessayez.',
        });
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [lastDoc, loadingMore]
  );

  useEffect(() => {
    if (!authReady || checkingAdmin || !user || !isAdmin) return;
    void loadOrdersPage('reset');
    void loadDoctorProfiles();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, checkingAdmin, user?.uid, isAdmin]);

  const applyDatePreset = useCallback((preset: DatePreset) => {
    setDatePreset(preset);
    const now = new Date();
    const todayStr = toLocalDateInput(now.getTime());

    if (preset === 'all') {
      setDateFrom('');
      setDateTo('');
    } else if (preset === 'today') {
      setDateFrom(todayStr);
      setDateTo(todayStr);
    } else if (preset === '7d') {
      const start = new Date(now);
      start.setDate(start.getDate() - 6);
      setDateFrom(toLocalDateInput(start.getTime()));
      setDateTo(todayStr);
    } else if (preset === '30d') {
      const start = new Date(now);
      start.setDate(start.getDate() - 29);
      setDateFrom(toLocalDateInput(start.getTime()));
      setDateTo(todayStr);
    } else if (preset === 'month') {
      const start = new Date(now.getFullYear(), now.getMonth(), 1);
      setDateFrom(toLocalDateInput(start.getTime()));
      setDateTo(todayStr);
    }
  }, []);

  const resetFilters = useCallback(() => {
    setSelectedDentist('all');
    setDatePreset('all');
    setDateFrom('');
    setDateTo('');
    setRequestFilter('all');
    setStatusFilter('all');
    setSearchQuery('');
    setSortBy('date-desc');
  }, []);

  // Build unique dentist dropdown options with counts
  const dentistOptions = useMemo(() => {
    const counts = new Map<string, { label: string; count: number }>();
    for (const ord of activeOrders) {
      const label = ord.doctorName.trim() || 'Praticien';
      const key = label.toLowerCase();
      const existing = counts.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        counts.set(key, { label, count: 1 });
      }
    }
    return Array.from(counts.entries())
      .map(([key, val]) => ({ key, ...val }))
      .sort((a, b) => a.label.localeCompare(b.label, 'fr', { sensitivity: 'base' }));
  }, [activeOrders]);

  // Build unique patient name suggestions for #admin-search autocomplete
  const patientSuggestions = useMemo(() => {
    const names = new Map<string, string>();
    for (const ord of activeOrders) {
      const rawName = (
        ord.patientName ||
        (!isDemoMode ? readCachedOrderSlip(ord.id)?.patientName : '') ||
        ''
      ).trim();
      if (!rawName) continue;
      const key = normalizeSearchText(rawName);
      if (key && !names.has(key)) {
        names.set(key, rawName);
      }
    }
    return Array.from(names.values()).sort((a, b) =>
      a.localeCompare(b, 'fr', { sensitivity: 'base' })
    );
  }, [activeOrders, isDemoMode]);

  // Apply all filters & sorting
  const filteredOrders = useMemo(() => {
    const fromMs = parseLocalDateStart(dateFrom);
    const toMs = parseLocalDateEnd(dateTo);
    const normalizedQuery = normalizeSearchText(searchQuery);
    const queryTokens = normalizedQuery ? normalizedQuery.split(' ') : [];

    const list = activeOrders.filter((ord) => {
      if (selectedDentist !== 'all' && ord.doctorName.trim().toLowerCase() !== selectedDentist) {
        return false;
      }
      if (fromMs !== null && ord.createdAtMs < fromMs) {
        return false;
      }
      if (toMs !== null && ord.createdAtMs > toMs) {
        return false;
      }
      if (requestFilter !== 'all' && ord.requestType !== requestFilter) {
        return false;
      }
      if (statusFilter !== 'all' && ord.deliveryStatus !== statusFilter) {
        return false;
      }
      if (queryTokens.length > 0) {
        const docProfile = ord.ownerId ? activeDoctorProfiles[ord.ownerId] : undefined;
        const patientName =
          ord.patientName ||
          (!isDemoMode ? readCachedOrderSlip(ord.id)?.patientName : '') ||
          '';
        const haystack = normalizeSearchText(
          [
            patientName,
            ord.id,
            ord.doctorName,
            ord.clinicName || '',
            ord.shadeCode || '',
            ord.estimateSummary || '',
            ord.selectedTeeth.join(' '),
            ord.attachmentNames.join(' '),
            REQUEST_LABELS[ord.requestType] || ord.requestType,
            docProfile?.email || '',
            docProfile?.phone || '',
          ].join(' ')
        );
        if (!queryTokens.every((token) => haystack.includes(token))) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sortBy === 'date-desc') {
      sorted.sort((a, b) => b.createdAtMs - a.createdAtMs);
    } else if (sortBy === 'date-asc') {
      sorted.sort((a, b) => a.createdAtMs - b.createdAtMs);
    } else if (sortBy === 'dentist-asc') {
      sorted.sort(
        (a, b) =>
          a.doctorName.localeCompare(b.doctorName, 'fr', { sensitivity: 'base' }) ||
          b.createdAtMs - a.createdAtMs
      );
    } else if (sortBy === 'total-desc') {
      sorted.sort(
        (a, b) =>
          parseEstimateAmount(b.estimateTotalDisplay) -
            parseEstimateAmount(a.estimateTotalDisplay) || b.createdAtMs - a.createdAtMs
      );
    }
    return sorted;
  }, [
    activeOrders,
    selectedDentist,
    dateFrom,
    dateTo,
    requestFilter,
    statusFilter,
    searchQuery,
    sortBy,
    activeDoctorProfiles,
    isDemoMode,
  ]);

  const kpis = useMemo(() => {
    const todayStr = toLocalDateInput(Date.now());
    const todayStart = parseLocalDateStart(todayStr) ?? 0;
    const todayEnd = parseLocalDateEnd(todayStr) ?? 0;

    const dentistSet = new Set<string>();
    let todayCount = 0;
    let totalAmount = 0;

    for (const ord of filteredOrders) {
      dentistSet.add(ord.doctorName.trim().toLowerCase());
      if (ord.createdAtMs >= todayStart && ord.createdAtMs <= todayEnd) {
        todayCount += 1;
      }
      totalAmount += parseEstimateAmount(ord.estimateTotalDisplay);
    }

    return {
      count: filteredOrders.length,
      dentists: dentistSet.size,
      todayCount,
      totalAmount,
    };
  }, [filteredOrders]);

  const hasActiveFilters =
    selectedDentist !== 'all' ||
    dateFrom !== '' ||
    dateTo !== '' ||
    requestFilter !== 'all' ||
    statusFilter !== 'all' ||
    searchQuery.trim() !== '';

  const handleExportCsv = () => {
    const headers = [
      'ID Commande',
      'Date réception',
      'Heure',
      'Dentiste',
      'Cabinet',
      'Téléphone',
      'E-mail',
      'Patient',
      'Type',
      'Dents (FDI)',
      'Teinte VITA',
      'Pièces jointes',
      'Résumé prestations',
      'Total estimé (DT)',
      'Statut',
    ];

    const rows = filteredOrders.map((ord) => {
      const d = new Date(ord.createdAtMs);
      const docProfile = ord.ownerId ? activeDoctorProfiles[ord.ownerId] : undefined;
      return [
        ord.id,
        d.toLocaleDateString('fr-FR'),
        d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
        ord.doctorName,
        ord.clinicName || docProfile?.clinicName || '',
        docProfile?.phone || '',
        docProfile?.email || '',
        ord.patientName || '',
        REQUEST_LABELS[ord.requestType] || ord.requestType,
        ord.selectedTeeth.join(' '),
        ord.shadeCode || '',
        ord.attachmentNames.join(' | '),
        ord.estimateSummary || '',
        ord.estimateTotalDisplay || '',
        getOrderStatusLabel(ord.deliveryStatus),
      ]
        .map(sanitizeCsvCell)
        .join(';');
    });

    const csv = `\uFEFF${headers.map(sanitizeCsvCell).join(';')}\n${rows.join('\n')}`;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const prefix = isDemoMode ? 'apercu_commandes_dekhil' : 'commandes_dekhil';
    link.download = `${prefix}_${toLocalDateInput(Date.now())}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handlePrintActiveOrder = () => {
    if (!activeOrder || typeof window === 'undefined') return;
    const triggered = printOrderSlip11x15(activeOrder.id);
    if (!triggered || isRunningInIframe()) {
      setShowIframePrintHint(true);
    }
  };

  const handleDownloadPrintableSlip = () => {
    if (!activeOrder) return;
    downloadPrintableOrderSlipHtml(activeOrder.id);
  };

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoginBusy(true);
    try {
      await signInWithEmail(loginEmail, loginPassword);
    } catch (err) {
      setLoginError(mapAuthErrorMessage(err));
    } finally {
      setLoginBusy(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoginError(null);
    setLoginBusy(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setLoginError(mapAuthErrorMessage(err));
    } finally {
      setLoginBusy(false);
    }
  };

  const activeOrderSlipData = useMemo(() => {
    if (!activeOrder) return null;
    if (!isDemoMode) {
      const cached = readCachedOrderSlip(activeOrder.id);
      if (cached) return cached;
    }
    const docProfile = activeOrder.ownerId ? activeDoctorProfiles[activeOrder.ownerId] : undefined;
    return buildOrderSlipFromSavedOrder(activeOrder, {
      requestTypeLabel: REQUEST_LABELS[activeOrder.requestType] || activeOrder.requestType,
      phone: docProfile?.phone || undefined,
      email: docProfile?.email || undefined,
      fallbackDoctorName: docProfile?.fullName || undefined,
      fallbackClinicName: docProfile?.clinicName || undefined,
    });
  }, [activeOrder, activeDoctorProfiles, isDemoMode]);

  // Top Header shared across all states
  const header = (
    <header className="sticky top-0 z-40 border-b border-[#DCE5EC] bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBackToSite}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#DCE5EC] bg-white px-3 py-1.5 text-xs font-semibold text-[#082A4E] hover:bg-[#F4F7F9] transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Retour au site</span>
          </button>

          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={LAB_INFO.logoUrl}
              alt=""
              aria-hidden="true"
              className="h-7 w-7 rounded object-contain shrink-0"
              referrerPolicy="no-referrer"
            />
            <div className="min-w-0 leading-tight">
              <p className="truncate font-display text-sm font-extrabold tracking-tight text-[#082A4E]">
                {LAB_INFO.name}
              </p>
              <p className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#1F8286]">
                <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                <span>Espace Administration</span>
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {((user && isAdmin) || isDemoMode) && (
            <>
              {!isDemoMode && (
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    void loadOrdersPage('reset');
                    void loadDoctorProfiles();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#DCE5EC] bg-white px-3 py-1.5 text-xs font-medium text-[#082A4E] hover:bg-[#F4F7F9] transition-colors cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 text-[#1F8286] ${loading ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span className="hidden md:inline">Actualiser</span>
                </button>
              )}

              <button
                type="button"
                disabled={filteredOrders.length === 0}
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#082A4E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0F3B69] transition-colors cursor-pointer disabled:opacity-50"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-[#5CD0D5]" aria-hidden="true" />
                <span className="hidden sm:inline">Exporter CSV</span>
              </button>
            </>
          )}

          {isDemoMode && (
            <button
              type="button"
              onClick={() => {
                setActiveOrder(null);
                setPreviewMode(false);
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 transition-colors cursor-pointer"
            >
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Quitter l’aperçu</span>
            </button>
          )}

          {user && (
            <div className="flex items-center gap-2 border-l border-[#DCE5EC] pl-2.5">
              <span className="hidden lg:inline max-w-[190px] truncate text-xs text-[#4A5D70]">
                {user.email}
              </span>
              <button
                type="button"
                onClick={() => void logout()}
                aria-label="Se déconnecter"
                className="inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-xs font-medium text-[#66798C] hover:bg-red-50 hover:text-red-700 transition-colors cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Quitter</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );

  // Loading auth state
  if ((!authReady || checkingAdmin) && !previewMode) {
    return (
      <div className="min-h-screen bg-[#F4F7F9]">
        {header}
        <div className="mx-auto flex max-w-md flex-col items-center justify-center px-4 py-28 text-center">
          <Loader2 className="h-7 w-7 animate-spin text-[#1F8286]" aria-hidden="true" />
          <p className="mt-3 text-sm font-medium text-[#4A5D70]">
            Vérification des droits administrateur…
          </p>
        </div>
      </div>
    );
  }

  // Signed-out Admin Sign-In screen
  if (!user && !previewMode) {
    return (
      <div className="min-h-screen bg-[#F4F7F9]">
        {header}
        <main className="mx-auto max-w-md px-4 py-16 sm:py-24">
          <div className="rounded-xl border border-[#DCE5EC] bg-white p-6 sm:p-8 shadow-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#082A4E] text-[#5CD0D5]">
              <Lock className="h-5 w-5" aria-hidden="true" />
            </div>
            <h1 className="mt-4 font-display text-2xl font-extrabold tracking-tight text-[#082A4E]">
              Connexion Administrateur
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-[#4A5D70]">
              Connectez-vous avec le compte administrateur vérifié du laboratoire pour consulter et
              filtrer toutes les commandes reçues.
            </p>

            <button
              type="button"
              disabled={loginBusy}
              onClick={handleGoogleLogin}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-md bg-[#082A4E] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0F3B69] transition-colors cursor-pointer disabled:opacity-60"
            >
              {loginBusy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              <span>Continuer avec Google</span>
            </button>

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-[#DCE5EC]" />
              <span className="text-[11px] font-medium uppercase tracking-wider text-[#66798C]">
                ou par e-mail
              </span>
              <div className="h-px flex-1 bg-[#DCE5EC]" />
            </div>

            <form onSubmit={handleLoginSubmit} className="space-y-3.5">
              <div>
                <label htmlFor="admin-email" className="block text-xs font-medium text-[#4A5D70]">
                  Adresse e-mail administrateur
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="admin@laboratoire.tn"
                  className="mt-1 h-10 w-full rounded-md border border-[#DCE5EC] bg-white px-3 text-sm text-[#1E2E3E] focus:border-[#082A4E] focus:outline-none focus:ring-2 focus:ring-[#3BB0B5]/30"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="block text-xs font-medium text-[#4A5D70]"
                >
                  Mot de passe
                </label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  className="mt-1 h-10 w-full rounded-md border border-[#DCE5EC] bg-white px-3 text-sm text-[#1E2E3E] focus:border-[#082A4E] focus:outline-none focus:ring-2 focus:ring-[#3BB0B5]/30"
                />
              </div>

              {loginError && (
                <p role="alert" className="text-xs font-medium text-red-700">
                  {loginError}
                </p>
              )}

              <button
                type="submit"
                disabled={loginBusy}
                className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-[#DCE5EC] bg-white px-4 py-2.5 text-sm font-semibold text-[#082A4E] hover:bg-[#F4F7F9] transition-colors cursor-pointer disabled:opacity-60"
              >
                <span>Se connecter</span>
              </button>
            </form>

            <div className="mt-6 border-t border-[#EBF1F5] pt-5">
              <button
                type="button"
                onClick={() => {
                  setActiveOrder(null);
                  resetFilters();
                  setPreviewMode(true);
                }}
                className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-[#3BB0B5]/50 bg-[#F2FBFB] px-4 py-2.5 text-xs font-semibold text-[#082A4E] hover:border-[#1F8286] hover:bg-[#E4F6F6] transition-colors cursor-pointer"
              >
                <Eye className="h-4 w-4 text-[#1F8286]" aria-hidden="true" />
                <span>Aperçu de l’interface (données de démonstration)</span>
              </button>
              <p className="mt-2 text-center text-[11px] leading-relaxed text-[#66798C]">
                Consultation en lecture seule avec des commandes fictives. Les vraies commandes
                restent protégées derrière la connexion administrateur.
              </p>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // Signed in but NOT a verified admin
  if (user && !isAdmin && !previewMode) {
    const emailMatchesAdmin = (ADMIN_EMAILS as readonly string[]).includes(
      (user.email || '').trim().toLowerCase()
    );
    return (
      <div className="min-h-screen bg-[#F4F7F9]">
        {header}
        <main className="mx-auto max-w-lg px-4 py-20">
          <div className="rounded-xl border border-[#DCE5EC] bg-white p-7 text-center shadow-sm">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-700">
              <ShieldAlert className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="mt-4 font-display text-xl font-extrabold text-[#082A4E]">
              Accès réservé à l’administration
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#4A5D70]">
              Vous êtes actuellement connecté en tant que{' '}
              <strong className="text-[#082A4E]">{user.email}</strong>.
              {emailMatchesAdmin && !user.emailVerified
                ? ' Votre adresse e-mail administrateur doit d’abord être vérifiée (ou utilisez la connexion Google) pour débloquer l’accès sécurisé.'
                : ' Ce compte ne dispose pas des droits administrateur pour consulter toutes les commandes.'}
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
              {emailMatchesAdmin && !user.emailVerified && (
                <button
                  type="button"
                  disabled={recheckBusy}
                  onClick={async () => {
                    setRecheckBusy(true);
                    try {
                      await refreshUser();
                    } finally {
                      setRecheckBusy(false);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#1F8286] px-4 py-2 text-sm font-semibold text-white hover:bg-[#196b6e] transition-colors cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw
                    className={`h-4 w-4 ${recheckBusy ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>Vérifier à nouveau</span>
                </button>
              )}

              <button
                type="button"
                onClick={onBackToSite}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#DCE5EC] bg-white px-4 py-2 text-sm font-semibold text-[#082A4E] hover:bg-[#F4F7F9] transition-colors cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Retour au site</span>
              </button>

              <button
                type="button"
                onClick={() => void logout()}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#082A4E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0F3B69] transition-colors cursor-pointer"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>Changer de compte</span>
              </button>
            </div>

            <div className="mt-5 border-t border-[#EBF1F5] pt-4">
              <button
                type="button"
                onClick={() => {
                  setActiveOrder(null);
                  resetFilters();
                  setPreviewMode(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#3BB0B5]/50 bg-[#F2FBFB] px-4 py-2 text-xs font-semibold text-[#082A4E] hover:border-[#1F8286] hover:bg-[#E4F6F6] transition-colors cursor-pointer"
              >
                <Eye className="h-3.5 w-3.5 text-[#1F8286]" aria-hidden="true" />
                <span>Aperçu de l’interface (données de démonstration)</span>
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F7F9] text-[#1E2E3E]">
      {header}

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Title Row */}
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1F8286]">
              Pilotage laboratoire
            </p>
            <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-[#082A4E]">
              Toutes les commandes
            </h1>
            <p className="mt-1 text-sm text-[#4A5D70]">
              Consultez l’ensemble des fiches transmises par les cabinets, filtrez par dentiste ou
              date de réception, et imprimez les bons 11×15 cm.
            </p>
          </div>
        </div>

        {/* Demo Preview Banner */}
        {isDemoMode && (
          <div
            role="status"
            className="mt-5 flex flex-col gap-3 rounded-xl border border-amber-300 bg-amber-50/95 px-4 py-3.5 text-sm text-amber-950 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-3">
              <Eye className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" />
              <div>
                <p className="font-semibold">Mode aperçu — Données fictives de démonstration</p>
                <p className="mt-0.5 text-xs leading-relaxed text-amber-900">
                  Vous explorez l’interface en lecture seule sans authentification. Connectez-vous
                  avec le compte administrateur vérifié pour consulter les vraies commandes.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setActiveOrder(null);
                setPreviewMode(false);
              }}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md bg-[#082A4E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0F3B69] transition-colors cursor-pointer"
            >
              <Lock className="h-3.5 w-3.5 text-[#5CD0D5]" aria-hidden="true" />
              <span>Se connecter en admin</span>
            </button>
          </div>
        )}

        {/* KPI Strip */}
        <div className="mt-6 grid grid-cols-2 divide-y divide-[#DCE5EC] overflow-hidden rounded-xl border border-[#DCE5EC] bg-white sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          <div className="px-5 py-4">
            <p className="text-xs font-medium text-[#66798C]">Commandes affichées</p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#082A4E]">
              {kpis.count}
              {kpis.count !== activeOrders.length && (
                <span className="ml-1.5 text-xs font-normal text-[#66798C]">
                  / {activeOrders.length}
                </span>
              )}
            </p>
          </div>
          <div className="px-5 py-4">
            <p className="text-xs font-medium text-[#66798C]">Dentistes concernés</p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#082A4E]">
              {kpis.dentists}
            </p>
          </div>
          <div className="px-5 py-4">
            <p className="text-xs font-medium text-[#66798C]">Reçues aujourd’hui</p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#1F8286]">
              {kpis.todayCount}
            </p>
          </div>
          <div className="px-5 py-4">
            <p className="text-xs font-medium text-[#66798C]">Montant estimé cumulé</p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#082A4E]">
              {formatDtAmount(kpis.totalAmount)}
              <span className="ml-1 text-xs font-semibold text-[#66798C]">DT</span>
            </p>
          </div>
        </div>

        {/* Permission / Fetch Error Banner */}
        {!isDemoMode && fetchError && (
          <div
            role="alert"
            className="mt-5 flex flex-col gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-3">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" />
              <div>
                <p className="font-semibold">
                  {fetchError.isPermissionDenied
                    ? 'Règles Firestore à publier'
                    : 'Erreur de chargement'}
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-amber-900">
                  {fetchError.message}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void loadOrdersPage('reset')}
              className="shrink-0 rounded-md border border-amber-400 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 transition-colors cursor-pointer"
            >
              Réessayer
            </button>
          </div>
        )}

        {/* Filter Bar */}
        <section
          aria-label="Filtres des commandes"
          className="mt-6 rounded-xl border border-[#DCE5EC] bg-white p-4 sm:p-5"
        >
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-12">
            {/* Search (including Patient Name) */}
            <div className="lg:col-span-4">
              <label
                htmlFor="admin-search"
                className="block text-[11px] font-semibold uppercase tracking-wider text-[#66798C]"
              >
                Nom du patient / Recherche
              </label>
              <div className="relative mt-1.5">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8EA0B2]"
                  aria-hidden="true"
                />
                <input
                  id="admin-search"
                  type="search"
                  list="admin-patient-suggestions"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Nom du patient, dentiste, cabinet, dents, teinte…"
                  className="h-10 w-full rounded-md border border-[#DCE5EC] bg-white pl-9 pr-3 text-sm text-[#1E2E3E] placeholder:text-[#8EA0B2] focus:border-[#082A4E] focus:outline-none focus:ring-2 focus:ring-[#3BB0B5]/30"
                />
                <datalist id="admin-patient-suggestions">
                  {patientSuggestions.map((name) => (
                    <option key={name} value={name} />
                  ))}
                </datalist>
              </div>
            </div>

            {/* Dentist Filter */}
            <div className="lg:col-span-3">
              <label
                htmlFor="admin-dentist-filter"
                className="block text-[11px] font-semibold uppercase tracking-wider text-[#66798C]"
              >
                Dentiste
              </label>
              <select
                id="admin-dentist-filter"
                value={selectedDentist}
                onChange={(e) => setSelectedDentist(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-md border border-[#DCE5EC] bg-white px-3 text-sm text-[#1E2E3E] focus:border-[#082A4E] focus:outline-none focus:ring-2 focus:ring-[#3BB0B5]/30"
              >
                <option value="all">Tous les dentistes ({dentistOptions.length})</option>
                {dentistOptions.map((opt) => (
                  <option key={opt.key} value={opt.key}>
                    {opt.label} ({opt.count})
                  </option>
                ))}
              </select>
            </div>

            {/* Request Type Filter */}
            <div className="lg:col-span-2">
              <label
                htmlFor="admin-request-filter"
                className="block text-[11px] font-semibold uppercase tracking-wider text-[#66798C]"
              >
                Type
              </label>
              <select
                id="admin-request-filter"
                value={requestFilter}
                onChange={(e) => setRequestFilter(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-md border border-[#DCE5EC] bg-white px-3 text-sm text-[#1E2E3E] focus:border-[#082A4E] focus:outline-none focus:ring-2 focus:ring-[#3BB0B5]/30"
              >
                <option value="all">Tous les types</option>
                <option value="decouverte">Offre découverte</option>
                <option value="devis">Devis</option>
                <option value="empreinte">Empreinte</option>
                <option value="reparation">Réparation</option>
                <option value="renseignement">Renseignement</option>
              </select>
            </div>

            {/* Status Filter */}
            <div className="lg:col-span-1">
              <label
                htmlFor="admin-status-filter"
                className="block text-[11px] font-semibold uppercase tracking-wider text-[#66798C]"
              >
                Statut
              </label>
              <select
                id="admin-status-filter"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-md border border-[#DCE5EC] bg-white px-2.5 text-sm text-[#1E2E3E] focus:border-[#082A4E] focus:outline-none focus:ring-2 focus:ring-[#3BB0B5]/30"
              >
                <option value="all">Tous</option>
                <option value="envoye">Envoyé</option>
                <option value="recu">Reçu</option>
                <option value="manuel">Manuel</option>
              </select>
            </div>

            {/* Sort */}
            <div className="lg:col-span-2">
              <label
                htmlFor="admin-sort"
                className="block text-[11px] font-semibold uppercase tracking-wider text-[#66798C]"
              >
                Trier par
              </label>
              <select
                id="admin-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="mt-1.5 h-10 w-full rounded-md border border-[#DCE5EC] bg-white px-3 text-sm text-[#1E2E3E] focus:border-[#082A4E] focus:outline-none focus:ring-2 focus:ring-[#3BB0B5]/30"
              >
                <option value="date-desc">Date (récentes)</option>
                <option value="date-asc">Date (anciennes)</option>
                <option value="dentist-asc">Dentiste (A→Z)</option>
                <option value="total-desc">Montant (élevé)</option>
              </select>
            </div>
          </div>

          {/* Reception Date Row */}
          <div className="mt-4 flex flex-col gap-3 border-t border-[#EBF1F5] pt-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#66798C]">
                  <Calendar className="h-3.5 w-3.5 text-[#1F8286]" aria-hidden="true" />
                  <span>Date de réception</span>
                </p>
                <div className="mt-1.5 inline-flex flex-wrap rounded-md border border-[#DCE5EC] bg-[#F4F7F9] p-0.5">
                  {(
                    [
                      ['all', 'Toutes'],
                      ['today', 'Aujourd’hui'],
                      ['7d', '7 jours'],
                      ['30d', '30 jours'],
                      ['month', 'Ce mois'],
                    ] as const
                  ).map(([preset, label]) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => applyDatePreset(preset)}
                      className={`rounded px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        datePreset === preset
                          ? 'bg-[#082A4E] text-white'
                          : 'text-[#4A5D70] hover:text-[#082A4E]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-end gap-2">
                <div>
                  <label
                    htmlFor="admin-date-from"
                    className="block text-[11px] font-medium text-[#66798C]"
                  >
                    Du
                  </label>
                  <input
                    id="admin-date-from"
                    type="date"
                    value={dateFrom}
                    onChange={(e) => {
                      setDateFrom(e.target.value);
                      setDatePreset('custom');
                    }}
                    className="mt-1 h-9 rounded-md border border-[#DCE5EC] bg-white px-2.5 text-xs text-[#1E2E3E] focus:border-[#082A4E] focus:outline-none focus:ring-2 focus:ring-[#3BB0B5]/30"
                  />
                </div>
                <div>
                  <label
                    htmlFor="admin-date-to"
                    className="block text-[11px] font-medium text-[#66798C]"
                  >
                    Au
                  </label>
                  <input
                    id="admin-date-to"
                    type="date"
                    value={dateTo}
                    onChange={(e) => {
                      setDateTo(e.target.value);
                      setDatePreset('custom');
                    }}
                    className="mt-1 h-9 rounded-md border border-[#DCE5EC] bg-white px-2.5 text-xs text-[#1E2E3E] focus:border-[#082A4E] focus:outline-none focus:ring-2 focus:ring-[#3BB0B5]/30"
                  />
                </div>
              </div>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 self-start rounded-md border border-[#DCE5EC] bg-white px-3 py-2 text-xs font-semibold text-[#4A5D70] hover:bg-[#F4F7F9] hover:text-[#082A4E] transition-colors cursor-pointer lg:self-end"
              >
                <FilterX className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Réinitialiser les filtres</span>
              </button>
            )}
          </div>
        </section>

        {/* Orders Listing */}
        <section className="mt-6 overflow-hidden rounded-xl border border-[#DCE5EC] bg-white">
          {!isDemoMode && loading ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <Loader2 className="h-6 w-6 animate-spin text-[#1F8286]" aria-hidden="true" />
              <p className="mt-3 text-sm text-[#4A5D70]">Chargement de toutes les commandes…</p>
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <p className="font-display text-base font-bold text-[#082A4E]">
                {activeOrders.length === 0
                  ? 'Aucune commande enregistrée pour le moment.'
                  : 'Aucune commande ne correspond à vos filtres.'}
              </p>
              <p className="mt-1 text-sm text-[#66798C]">
                {activeOrders.length === 0
                  ? 'Les commandes transmises par les praticiens connectés apparaîtront automatiquement ici.'
                  : 'Modifiez la période de réception, le dentiste ou la recherche pour afficher plus de résultats.'}
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-[#082A4E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F3B69] transition-colors cursor-pointer"
                >
                  <FilterX className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Afficher toutes les commandes</span>
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden overflow-x-auto lg:block">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#DCE5EC] bg-[#F4F7F9] text-[11px] font-semibold uppercase tracking-wider text-[#4A5D70]">
                      <th className="px-4 py-3">Réception</th>
                      <th className="px-4 py-3">Dentiste / Cabinet</th>
                      <th className="px-4 py-3">Patient</th>
                      <th className="px-4 py-3">Type</th>
                      <th className="px-4 py-3">Dents & Teinte</th>
                      <th className="px-4 py-3">Pièces</th>
                      <th className="px-4 py-3 text-right">Estimation</th>
                      <th className="px-4 py-3">Statut</th>
                      <th className="px-4 py-3 text-right">Fiche</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EBF1F5]">
                    {filteredOrders.map((ord) => {
                      const d = new Date(ord.createdAtMs);
                      const docProfile = ord.ownerId ? activeDoctorProfiles[ord.ownerId] : undefined;
                      const clinic = ord.clinicName || docProfile?.clinicName;
                      const isUnseen = !viewedOrderIds.has(ord.id) && ord.deliveryStatus !== 'recu';
                      return (
                        <tr
                          key={ord.id}
                          onClick={() => handleOpenOrder(ord)}
                          className={`cursor-pointer transition-colors hover:bg-[#F2FBFB] ${
                            isUnseen ? 'bg-[#F0FAFB]/70' : ''
                          }`}
                        >
                          <td className="whitespace-nowrap px-4 py-3.5 align-top">
                            <p className="font-mono text-xs font-semibold tabular-nums text-[#082A4E]">
                              {d.toLocaleDateString('fr-FR', {
                                day: '2-digit',
                                month: '2-digit',
                                year: 'numeric',
                              })}
                            </p>
                            <p className="font-mono text-[11px] tabular-nums text-[#66798C]">
                              {d.toLocaleTimeString('fr-FR', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </p>
                          </td>
                          <td className="px-4 py-3.5 align-top">
                            <p className="font-semibold text-[#082A4E]">{ord.doctorName}</p>
                            {clinic && (
                              <p className="text-xs text-[#66798C]">{clinic}</p>
                            )}
                            {docProfile?.phone && (
                              <p className="mt-0.5 font-mono text-[11px] tabular-nums text-[#1F8286]">
                                {docProfile.phone}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3.5 align-top text-xs text-[#1E2E3E]">
                            {ord.patientName || <span className="text-[#8EA0B2]">—</span>}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3.5 align-top text-xs font-medium text-[#1E2E3E]">
                            {REQUEST_LABELS[ord.requestType] || ord.requestType}
                          </td>
                          <td className="px-4 py-3.5 align-top text-xs">
                            {ord.selectedTeeth.length > 0 ? (
                              <p className="max-w-[190px] font-mono text-[11px] text-[#082A4E]">
                                {ord.selectedTeeth.join(', ')}
                              </p>
                            ) : (
                              <span className="text-[#8EA0B2]">—</span>
                            )}
                            {ord.shadeCode && (
                              <p className="mt-0.5 text-[11px] font-medium text-[#1F8286]">
                                Teinte {ord.shadeCode}
                              </p>
                            )}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3.5 align-top text-xs text-[#4A5D70]">
                            {ord.attachmentNames.length > 0 ? (
                              <span className="inline-flex items-center gap-1 font-mono text-[11px] font-medium text-[#082A4E]">
                                <Paperclip className="h-3.5 w-3.5 text-[#1F8286]" aria-hidden="true" />
                                {ord.attachmentNames.length}
                              </span>
                            ) : (
                              <span className="text-[#8EA0B2]">0</span>
                            )}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3.5 text-right align-top font-mono text-xs font-semibold tabular-nums text-[#082A4E]">
                            {ord.estimateTotalDisplay ? (
                              `${ord.estimateTotalDisplay} DT`
                            ) : (
                              <span className="font-normal text-[#8EA0B2]">—</span>
                            )}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3.5 align-top">
                            <span
                              className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${getOrderStatusBadgeClass(
                                ord.deliveryStatus
                              )}`}
                            >
                              {getOrderStatusLabel(ord.deliveryStatus)}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3.5 text-right align-top">
                            <button
                              type="button"
                              aria-label={
                                isUnseen
                                  ? `Voir et marquer comme reçue la commande de ${ord.doctorName}`
                                  : `Voir la commande de ${ord.doctorName}`
                              }
                              onClick={(e) => {
                                e.stopPropagation();
                                handleOpenOrder(ord);
                              }}
                              className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                                isUnseen
                                  ? 'ddl-unseen-blink border-[#082A4E] bg-[#1F8286] text-white'
                                  : 'border-[#DCE5EC] bg-white font-medium text-[#082A4E] hover:border-[#1F8286] hover:text-[#1F8286]'
                              }`}
                            >
                              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Voir</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile / Tablet Cards */}
              <ul className="divide-y divide-[#EBF1F5] lg:hidden">
                {filteredOrders.map((ord) => {
                  const d = new Date(ord.createdAtMs);
                  const docProfile = ord.ownerId ? activeDoctorProfiles[ord.ownerId] : undefined;
                  const clinic = ord.clinicName || docProfile?.clinicName;
                  const isUnseen = !viewedOrderIds.has(ord.id) && ord.deliveryStatus !== 'recu';
                  return (
                    <li
                      key={ord.id}
                      onClick={() => handleOpenOrder(ord)}
                      className={`cursor-pointer p-4 transition-colors hover:bg-[#F2FBFB] ${
                        isUnseen ? 'bg-[#F0FAFB]/70' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-[#082A4E]">
                            {ord.doctorName}
                          </p>
                          {clinic && <p className="truncate text-xs text-[#66798C]">{clinic}</p>}
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          {isUnseen && (
                            <span className="ddl-unseen-blink inline-flex items-center gap-1 rounded border border-[#082A4E] bg-[#1F8286] px-2 py-0.5 text-[11px] font-semibold text-white">
                              <Eye className="h-3 w-3" aria-hidden="true" />
                              <span>Voir</span>
                            </span>
                          )}
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${getOrderStatusBadgeClass(
                              ord.deliveryStatus
                            )}`}
                          >
                            {getOrderStatusLabel(ord.deliveryStatus)}
                          </span>
                        </div>
                      </div>

                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#4A5D70]">
                        <span className="font-mono font-medium tabular-nums text-[#082A4E]">
                          {d.toLocaleDateString('fr-FR')} à{' '}
                          {d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                        <span>· {REQUEST_LABELS[ord.requestType] || ord.requestType}</span>
                        {ord.patientName && <span>· Patient : {ord.patientName}</span>}
                      </div>

                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex flex-wrap items-center gap-2 text-[#66798C]">
                          {ord.selectedTeeth.length > 0 && (
                            <span className="font-mono text-[11px] text-[#082A4E]">
                              Dents : {ord.selectedTeeth.join(', ')}
                            </span>
                          )}
                          {ord.shadeCode && (
                            <span className="font-medium text-[#1F8286]">
                              Teinte {ord.shadeCode}
                            </span>
                          )}
                          {ord.attachmentNames.length > 0 && (
                            <span className="inline-flex items-center gap-1 font-mono text-[11px]">
                              <Paperclip className="h-3 w-3" aria-hidden="true" />
                              {ord.attachmentNames.length}
                            </span>
                          )}
                        </div>
                        {ord.estimateTotalDisplay && (
                          <span className="font-mono font-bold tabular-nums text-[#1F8286]">
                            {ord.estimateTotalDisplay} DT
                          </span>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </>
          )}

          {/* Pagination Footer */}
          {!isDemoMode && hasMore && !loading && (
            <div className="border-t border-[#DCE5EC] bg-[#F4F7F9] px-4 py-3 text-center">
              <button
                type="button"
                disabled={loadingMore}
                onClick={() => void loadOrdersPage('more')}
                className="inline-flex items-center gap-2 rounded-md border border-[#DCE5EC] bg-white px-4 py-2 text-xs font-semibold text-[#082A4E] hover:bg-[#EBF1F5] transition-colors cursor-pointer disabled:opacity-60"
              >
                {loadingMore && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                <span>Charger les commandes plus anciennes</span>
              </button>
            </div>
          )}
        </section>

        {/* Note on CSV export & count */}
        {(isDemoMode || !loading) && activeOrders.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#66798C]">
            <p>
              {filteredOrders.length} commande{filteredOrders.length > 1 ? 's' : ''} affichée
              {filteredOrders.length > 1 ? 's' : ''} sur {activeOrders.length} chargée
              {activeOrders.length > 1 ? 's' : ''}.
              {isDemoMode ? ' (Jeu de données fictives de démonstration.)' : ''}
            </p>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1 font-medium text-[#1F8286] hover:text-[#082A4E] transition-colors cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Télécharger la sélection (CSV Excel)</span>
            </button>
          </div>
        )}
      </main>

      {/* Order Detail Modal */}
      {activeOrder && activeOrderSlipData && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Détail de la commande"
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#082A4E]/50 p-4 backdrop-blur-[2px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveOrder(null);
          }}
        >
          <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-[#DCE5EC] bg-white shadow-2xl">
            <div className="flex items-center justify-between gap-3 bg-[#082A4E] px-5 py-3.5 text-white">
              <div className="min-w-0">
                <p className="truncate font-display text-sm font-bold">
                  {activeOrder.doctorName}
                  {activeOrder.patientName ? ` — Patient : ${activeOrder.patientName}` : ''}
                </p>
                <p className="font-mono text-[11px] text-[#5CD0D5]">
                  Reçue le{' '}
                  {new Date(activeOrder.createdAtMs).toLocaleDateString('fr-FR', {
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric',
                  })}{' '}
                  à{' '}
                  {new Date(activeOrder.createdAtMs).toLocaleTimeString('fr-FR', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}{' '}
                  · ID {activeOrder.id}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrintActiveOrder}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#3BB0B5] px-3 py-1.5 text-xs font-semibold text-[#051B31] hover:bg-[#5CD0D5] transition-colors cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Imprimer 11×15 cm</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadPrintableSlip}
                  title="Télécharger la fiche autonome 11×15 cm"
                  aria-label="Télécharger la fiche 11×15 cm"
                  className="inline-flex items-center gap-1.5 rounded-md border border-white/25 bg-white/10 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-white/20 transition-colors cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5 text-[#5CD0D5]" aria-hidden="true" />
                  <span className="hidden md:inline">Fiche 11×15</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowIframePrintHint(false);
                    setActiveOrder(null);
                  }}
                  aria-label="Fermer la fiche"
                  className="rounded p-1 text-white/75 hover:bg-white/15 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {receiptNotice && (
              <div
                role="status"
                className={`border-b px-5 py-2.5 text-xs font-medium ${
                  receiptNotice.tone === 'success'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                    : receiptNotice.tone === 'warning'
                      ? 'border-amber-200 bg-amber-50 text-amber-950'
                      : 'border-[#B8D8E6] bg-[#E8F6F8] text-[#082A4E]'
                }`}
              >
                {receiptNotice.text}
              </div>
            )}

            {showIframePrintHint && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200 bg-amber-50 px-5 py-2 text-xs text-amber-950">
                <span>
                  Si la fenêtre d’impression est bloquée par l’aperçu intégré, ouvrez le site dans
                  un onglet navigateur ou téléchargez la fiche prête à imprimer en{' '}
                  <strong>11 × 15 cm</strong>.
                </span>
                <button
                  type="button"
                  onClick={handleDownloadPrintableSlip}
                  className="inline-flex shrink-0 items-center gap-1 rounded bg-[#082A4E] px-2.5 py-1 font-semibold text-white hover:bg-[#0F3B69] transition-colors cursor-pointer"
                >
                  <Download className="h-3 w-3 text-[#5CD0D5]" aria-hidden="true" />
                  <span>Télécharger la fiche 11×15</span>
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 gap-6 overflow-y-auto bg-[#F4F7F9] p-5 md:grid-cols-12">
              {/* Left: Dentist & Order Info */}
              <div className="space-y-4 md:col-span-5">
                {(() => {
                  const docProfile = activeOrder.ownerId
                    ? activeDoctorProfiles[activeOrder.ownerId]
                    : undefined;
                  return (
                    <div className="rounded-lg border border-[#DCE5EC] bg-white p-4">
                      <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#1F8286]">
                        <UserRound className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Coordonnées du praticien</span>
                      </p>
                      <p className="mt-2 font-display text-base font-bold text-[#082A4E]">
                        {activeOrder.doctorName}
                      </p>
                      {(activeOrder.clinicName || docProfile?.clinicName) && (
                        <p className="text-xs text-[#4A5D70]">
                          {activeOrder.clinicName || docProfile?.clinicName}
                        </p>
                      )}
                      <div className="mt-3 space-y-1.5 text-xs text-[#4A5D70]">
                        {docProfile?.phone && (
                          <a
                            href={`tel:${docProfile.phone.replace(/\s+/g, '')}`}
                            className="flex items-center gap-2 font-mono font-medium text-[#082A4E] hover:text-[#1F8286]"
                          >
                            <Phone className="h-3.5 w-3.5 text-[#1F8286]" aria-hidden="true" />
                            <span>{docProfile.phone}</span>
                          </a>
                        )}
                        {docProfile?.email && (
                          <a
                            href={`mailto:${docProfile.email}`}
                            className="flex items-center gap-2 text-[#082A4E] hover:text-[#1F8286] break-all"
                          >
                            <Mail className="h-3.5 w-3.5 shrink-0 text-[#1F8286]" aria-hidden="true" />
                            <span>{docProfile.email}</span>
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })()}

                <div className="rounded-lg border border-[#DCE5EC] bg-white p-4 text-xs space-y-2.5">
                  <div className="flex justify-between gap-2">
                    <span className="text-[#66798C]">Objet</span>
                    <span className="font-semibold text-[#082A4E] text-right">
                      {REQUEST_LABELS[activeOrder.requestType] || activeOrder.requestType}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#66798C]">Patient</span>
                    <span className="font-medium text-[#082A4E]">
                      {activeOrder.patientName || '—'}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#66798C]">Teinte VITA</span>
                    <span className="font-mono font-semibold text-[#1F8286]">
                      {activeOrder.shadeCode || '—'}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#66798C]">Total indicatif</span>
                    <span className="font-mono font-bold tabular-nums text-[#082A4E]">
                      {activeOrder.estimateTotalDisplay
                        ? `${activeOrder.estimateTotalDisplay} DT`
                        : '—'}
                    </span>
                  </div>
                  {activeOrder.selectedTeeth.length > 0 && (
                    <div className="border-t border-[#EBF1F5] pt-2.5">
                      <p className="text-[#66798C]">Dents concernées (FDI)</p>
                      <p className="mt-1 font-mono font-semibold text-[#082A4E]">
                        {activeOrder.selectedTeeth.join(', ')}
                      </p>
                    </div>
                  )}
                  {activeOrder.estimateSummary && (
                    <div className="border-t border-[#EBF1F5] pt-2.5">
                      <p className="text-[#66798C]">Prestations / Résumé</p>
                      <p className="mt-1 whitespace-pre-wrap leading-relaxed text-[#1E2E3E]">
                        {activeOrder.estimateSummary}
                      </p>
                    </div>
                  )}
                  {activeOrder.attachmentNames.length > 0 && (
                    <div className="border-t border-[#EBF1F5] pt-2.5">
                      <p className="text-[#66798C]">
                        Pièces jointes ({activeOrder.attachmentNames.length})
                      </p>
                      <ul className="mt-1 space-y-1">
                        {activeOrder.attachmentNames.map((name, idx) => (
                          <li
                            key={`${name}-${idx}`}
                            className="flex items-center gap-1.5 font-mono text-[11px] text-[#082A4E] break-all"
                          >
                            <Paperclip
                              className="h-3 w-3 shrink-0 text-[#1F8286]"
                              aria-hidden="true"
                            />
                            <span>{name}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>

              {/* Right: Printable Order Slip Preview */}
              <div className="flex justify-center md:col-span-7">
                <OrderSlipCard data={activeOrderSlipData} className="w-full max-w-[420px]" />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Print Portal for 11cm × 15cm output */}
      {activeOrderSlipData &&
        printPortalTarget &&
        createPortal(
          <OrderSlipCard data={activeOrderSlipData} forPrint />,
          printPortalTarget
        )}
    </div>
  );
}
