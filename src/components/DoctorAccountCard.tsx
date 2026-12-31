import { type FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  FileText,
  History,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  Mail,
  Phone,
  RefreshCw,
  ShieldCheck,
  User,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { mapAuthErrorMessage, type SavedOrderSummary, useAuth } from '../context/AuthContext';
import { PRECISION_EASE } from './MotionPrimitives';
import { OrderSlipCard } from './OrderSlipCard';
import {
  buildOrderSlipFromSavedOrder,
  computeOrderPreviewPosition,
  readCachedOrderSlip,
  type PreviewPanelPosition,
} from '../utils/orderSlip';

type AuthMode = 'login' | 'register' | 'reset';

const REQUEST_LABELS: Record<string, string> = {
  decouverte: 'Offre découverte',
  devis: 'Devis',
  empreinte: 'Empreinte',
  reparation: 'Réparation',
  renseignement: 'Renseignement',
};

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.88-3c-1.07.72-2.45 1.15-4.05 1.15-3.12 0-5.76-2.1-6.7-4.93H1.29v3.1A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.3 14.32a7.21 7.21 0 0 1 0-4.64v-3.1H1.29a12 12 0 0 0 0 10.84l4.01-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0 7.31 0 3.25 2.69 1.29 6.58l4.01 3.1C6.24 6.85 8.88 4.75 12 4.75Z"
      />
    </svg>
  );
}

interface DoctorAccountCardProps {
  embedded?: boolean;
}

export function DoctorAccountCard({ embedded = false }: DoctorAccountCardProps) {
  const idBase = embedded ? 'modal-auth' : 'auth';
  const anchorId = embedded ? undefined : 'espace-praticien';
  const cardClass = embedded
    ? 'bg-white'
    : 'relative scroll-mt-24 mb-6 overflow-hidden rounded-2xl border border-[#DCE5EC] bg-white ddl-shadow-studio';

  const {
    authReady,
    user,
    profile,
    orders,
    isAdmin,
    loadingOrders,
    verificationSendState,
    verificationError,
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
    sendResetEmail,
    resendVerificationEmail,
    refreshUser,
    saveProfileDetails,
    logout,
  } = useAuth();

  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');

  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const [showProfileForm, setShowProfileForm] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [editName, setEditName] = useState('');
  const [editClinic, setEditClinic] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);

  const [hoveredOrder, setHoveredOrder] = useState<SavedOrderSummary | null>(null);
  const [previewPos, setPreviewPos] = useState<PreviewPanelPosition | null>(null);
  const closePreviewTimerRef = useRef<number | null>(null);

  const clearPreviewCloseTimer = useCallback(() => {
    if (closePreviewTimerRef.current !== null) {
      window.clearTimeout(closePreviewTimerRef.current);
      closePreviewTimerRef.current = null;
    }
  }, []);

  const closeOrderPreview = useCallback(() => {
    clearPreviewCloseTimer();
    setHoveredOrder(null);
    setPreviewPos(null);
  }, [clearPreviewCloseTimer]);

  const scheduleClosePreview = useCallback(() => {
    clearPreviewCloseTimer();
    closePreviewTimerRef.current = window.setTimeout(() => {
      setHoveredOrder(null);
      setPreviewPos(null);
      closePreviewTimerRef.current = null;
    }, 150);
  }, [clearPreviewCloseTimer]);

  const openOrderPreview = useCallback(
    (ord: SavedOrderSummary, el: HTMLElement) => {
      clearPreviewCloseTimer();
      const rect = el.getBoundingClientRect();
      setPreviewPos(
        computeOrderPreviewPosition(rect, window.innerWidth, window.innerHeight, 404, 620)
      );
      setHoveredOrder(ord);
    },
    [clearPreviewCloseTimer]
  );

  useEffect(() => {
    if (!hoveredOrder) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeOrderPreview();
    };
    const handleViewportChange = () => closeOrderPreview();
    window.addEventListener('keydown', handleKey);
    window.addEventListener('resize', handleViewportChange);
    return () => {
      window.removeEventListener('keydown', handleKey);
      window.removeEventListener('resize', handleViewportChange);
    };
  }, [hoveredOrder, closeOrderPreview]);

  useEffect(() => {
    return () => clearPreviewCloseTimer();
  }, [clearPreviewCloseTimer]);

  useEffect(() => {
    if (!showHistory) {
      closeOrderPreview();
    }
  }, [showHistory, closeOrderPreview]);

  useEffect(() => {
    if (profile) {
      setEditName(profile.fullName || '');
      setEditClinic(profile.clinicName || '');
      setEditPhone(profile.phone || '');
    }
  }, [profile]);

  const inputBaseClass =
    'h-11 w-full rounded-xl border border-[#DCE5EC] bg-[#F7FAFC] pl-10 pr-3.5 text-sm text-[#152536] placeholder:text-[#8EA0B2] transition-all duration-200 hover:border-[#B9CBD8] focus:border-[#1F8286] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#3BB0B5]/15';

  if (!authReady) {
    return (
      <div
        id={anchorId}
        className={`${cardClass} ${embedded ? 'p-2' : 'p-6'} flex items-center gap-3 text-sm text-[#66798c]`}
      >
        <Loader2 className="h-4 w-4 animate-spin text-[#1F8286]" aria-hidden="true" />
        <span>Chargement de l’espace praticien…</span>
      </div>
    );
  }

  // Signed-in doctor dashboard card
  if (user) {
    const displayName = profile?.fullName || user.displayName || 'Praticien connecté';
    const initials = displayName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('');

    const handleSaveProfile = async (e: FormEvent) => {
      e.preventDefault();
      setSavingProfile(true);
      setErrorMsg(null);
      setProfileSaved(false);
      try {
        await saveProfileDetails({
          fullName: editName,
          clinicName: editClinic,
          phone: editPhone,
        });
        setProfileSaved(true);
        window.setTimeout(() => setProfileSaved(false), 2500);
      } catch (err) {
        setErrorMsg(
          err instanceof Error ? err.message : 'Impossible d’enregistrer le profil.'
        );
      } finally {
        setSavingProfile(false);
      }
    };

    return (
      <div id={anchorId} className={cardClass}>
        {!embedded && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#082A4E] via-[#3BB0B5] to-[#E5C17B]"
          />
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 bg-gradient-to-r from-[#F4F8FB] to-white px-5 py-4.5 sm:px-6">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#082A4E] to-[#1F8286] text-xs font-extrabold tracking-wide text-white shadow-[0_8px_20px_-8px_rgba(8,42,78,0.45)]">
              {initials || <UserCheck className="h-5 w-5" aria-hidden="true" />}
            </div>
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-bold text-[#082a4e]">
                {displayName}
              </p>
              <p className="truncate text-xs text-[#66798c]">{user.email}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setShowProfileForm((v) => !v);
                setShowHistory(false);
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-all duration-200 cursor-pointer whitespace-nowrap ${
                showProfileForm
                  ? 'border-[#082A4E] bg-[#082A4E] text-white shadow-sm'
                  : 'border-[#dce5ec] bg-white text-[#082a4e] hover:border-[#3bb0b5]/60 hover:bg-[#f4f7f9]'
              }`}
            >
              <span>Mon profil</span>
              {showProfileForm ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setShowHistory((v) => !v);
                setShowProfileForm(false);
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-all duration-200 cursor-pointer whitespace-nowrap ${
                showHistory
                  ? 'border-[#082A4E] bg-[#082A4E] text-white shadow-sm'
                  : 'border-[#dce5ec] bg-white text-[#082a4e] hover:border-[#3bb0b5]/60 hover:bg-[#f4f7f9]'
              }`}
            >
              <History
                className={`h-3.5 w-3.5 ${showHistory ? 'text-[#5cd0d5]' : 'text-[#1f8286]'}`}
                aria-hidden="true"
              />
              <span>Mes commandes ({orders.length})</span>
            </button>

            {isAdmin && (
              <a
                href="#admin"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#1f8286]/35 bg-[#1f8286]/[0.08] px-3 py-2 text-xs font-semibold text-[#082a4e] hover:bg-[#1f8286]/15 transition-colors whitespace-nowrap"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-[#1f8286]" aria-hidden="true" />
                <span>Espace Admin</span>
              </a>
            )}

            <button
              type="button"
              onClick={() => void logout()}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-2 text-xs font-medium text-[#66798c] hover:bg-red-50 hover:text-red-700 transition-colors cursor-pointer whitespace-nowrap"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Quitter</span>
            </button>
          </div>
        </div>

        {!user.emailVerified && (
          <div className="border-t border-[#dce5ec]/80 bg-[#3bb0b5]/[0.06] px-5 py-3.5 text-xs text-[#4a5d70] sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="leading-relaxed">
                Votre espace praticien est <strong className="text-[#082a4e]">actif</strong> sans
                attente.{' '}
                {verificationSendState === 'error'
                  ? verificationError ||
                    'L’e-mail de confirmation Firebase n’a pas pu être envoyé.'
                  : 'La confirmation par e-mail est facultative.'}
              </p>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={busy || verificationSendState === 'sending'}
                  onClick={async () => {
                    setBusy(true);
                    setErrorMsg(null);
                    setInfoMsg(null);
                    try {
                      await resendVerificationEmail();
                      setInfoMsg(
                        'Demande renvoyée. Si Gmail ne la reçoit pas, votre compte reste pleinement utilisable.'
                      );
                    } catch (err) {
                      setErrorMsg(mapAuthErrorMessage(err));
                    } finally {
                      setBusy(false);
                    }
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#dce5ec] bg-white px-3 py-1.5 text-[11px] font-medium text-[#082a4e] hover:bg-[#f4f7f9] transition-colors cursor-pointer disabled:opacity-60"
                >
                  {verificationSendState === 'sending' ? 'Envoi…' : 'Renvoyer le lien'}
                </button>

                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    setErrorMsg(null);
                    setInfoMsg(null);
                    try {
                      const verified = await refreshUser();
                      if (!verified) {
                        setInfoMsg('E-mail non confirmé pour le moment.');
                      }
                    } catch {
                      setErrorMsg('Impossible de vérifier le statut pour le moment.');
                    } finally {
                      setBusy(false);
                    }
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#dce5ec] bg-white px-3 py-1.5 text-[11px] font-medium text-[#082a4e] hover:bg-[#f4f7f9] transition-colors cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw className="h-3 w-3" aria-hidden="true" />
                  <span>Actualiser</span>
                </button>

                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    setErrorMsg(null);
                    setInfoMsg(null);
                    try {
                      await signInWithGoogle();
                    } catch (err) {
                      setErrorMsg(mapAuthErrorMessage(err));
                    } finally {
                      setBusy(false);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#082a4e] px-3 py-1.5 text-[11px] font-medium text-white hover:bg-[#0f3b69] transition-colors cursor-pointer disabled:opacity-60"
                >
                  <GoogleMark />
                  <span>Continuer avec Google</span>
                </button>
              </div>
            </div>
            {infoMsg && <p className="mt-2 text-[11px] font-medium text-[#1f8286]">{infoMsg}</p>}
            {errorMsg && !showProfileForm && (
              <p className="mt-2 text-[11px] font-medium text-red-700">{errorMsg}</p>
            )}
          </div>
        )}

        <AnimatePresence initial={false}>
          {showProfileForm && (
            <motion.form
              key="profile-drawer"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.28, ease: PRECISION_EASE }}
              onSubmit={handleSaveProfile}
              className="overflow-hidden border-t border-[#dce5ec]"
            >
              <div className="space-y-4 p-5 sm:p-6">
                <p className="text-xs text-[#66798c]">
                  Ces coordonnées pré-remplissent automatiquement vos prochaines commandes.
                </p>
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#364A5E]">
                      Nom du praticien
                    </label>
                    <div className="relative">
                      <User
                        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8EA0B2]"
                        aria-hidden="true"
                      />
                      <input
                        type="text"
                        required
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className={inputBaseClass}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#364A5E]">
                      Cabinet
                    </label>
                    <input
                      type="text"
                      value={editClinic}
                      onChange={(e) => setEditClinic(e.target.value)}
                      className="h-11 w-full rounded-xl border border-[#DCE5EC] bg-[#F7FAFC] px-3.5 text-sm text-[#152536] transition-all duration-200 hover:border-[#B9CBD8] focus:border-[#1F8286] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#3BB0B5]/15"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#364A5E]">
                      Téléphone
                    </label>
                    <div className="relative">
                      <Phone
                        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8EA0B2]"
                        aria-hidden="true"
                      />
                      <input
                        type="tel"
                        value={editPhone}
                        onChange={(e) => setEditPhone(e.target.value)}
                        className={inputBaseClass}
                      />
                    </div>
                  </div>
                </div>

                {errorMsg && <p className="text-xs font-medium text-red-700">{errorMsg}</p>}
                {profileSaved && (
                  <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1f8286]">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Profil enregistré.
                  </p>
                )}

                <div>
                  <motion.button
                    type="submit"
                    whileTap={{ scale: 0.97 }}
                    disabled={savingProfile}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-b from-[#0C3661] to-[#082A4E] px-5 py-2.5 text-xs font-semibold text-white shadow-[0_8px_18px_-8px_rgba(8,42,78,0.6)] hover:from-[#124578] hover:to-[#0C3661] transition-all cursor-pointer disabled:opacity-60"
                  >
                    {savingProfile && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                    <span>{savingProfile ? 'Enregistrement…' : 'Enregistrer'}</span>
                  </motion.button>
                </div>
              </div>
            </motion.form>
          )}
        </AnimatePresence>

        <AnimatePresence initial={false}>
          {showHistory && (
            <motion.div
              key="history-drawer"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.28, ease: PRECISION_EASE }}
              className="overflow-hidden border-t border-[#dce5ec]"
            >
              <div className="p-5 sm:p-6">
                {loadingOrders ? (
                  <p className="text-xs text-[#66798c]">Chargement de l’historique…</p>
                ) : orders.length === 0 ? (
                  <p className="text-sm text-[#66798c]">
                    Aucune commande enregistrée pour le moment. Vos prochains envois apparaîtront ici.
                  </p>
                ) : (
                  <>
                    <p className="mb-2.5 text-[11px] text-[#66798c]">
                      Survolez ou cliquez sur une commande pour afficher la fiche envoyée au laboratoire.
                    </p>
                    <ul className="max-h-60 divide-y divide-[#ebf1f5] overflow-y-auto pr-1">
                      {orders.map((ord) => {
                        const isPreviewOpen = hoveredOrder?.id === ord.id;
                        return (
                          <li
                            key={ord.id}
                            tabIndex={0}
                            aria-label={`Aperçu de la fiche ${REQUEST_LABELS[ord.requestType] || ord.requestType}${ord.patientName ? ` pour ${ord.patientName}` : ''}`}
                            onMouseEnter={(e) => openOrderPreview(ord, e.currentTarget)}
                            onMouseLeave={scheduleClosePreview}
                            onFocus={(e) => openOrderPreview(ord, e.currentTarget)}
                            onBlur={scheduleClosePreview}
                            onClick={(e) => {
                              if (isPreviewOpen) {
                                closeOrderPreview();
                              } else {
                                openOrderPreview(ord, e.currentTarget);
                              }
                            }}
                            className={`group flex cursor-pointer flex-col gap-1 rounded-lg px-2.5 py-3 transition-colors focus:outline-none focus:ring-2 focus:ring-[#3bb0b5]/40 sm:flex-row sm:items-center sm:justify-between ${
                              isPreviewOpen ? 'bg-[#eaf7f7]' : 'hover:bg-[#f2fbfb]'
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-[#082a4e]">
                                {REQUEST_LABELS[ord.requestType] || ord.requestType}
                                {ord.patientName ? ` · Patient : ${ord.patientName}` : ''}
                              </p>
                              <p className="mt-0.5 text-xs text-[#66798c]">
                                {new Date(ord.createdAtMs).toLocaleDateString('fr-FR', {
                                  day: '2-digit',
                                  month: 'short',
                                  year: 'numeric',
                                })}
                                {ord.selectedTeeth.length > 0
                                  ? ` · Dents : ${ord.selectedTeeth.join(', ')}`
                                  : ''}
                                {ord.shadeCode ? ` · Teinte ${ord.shadeCode}` : ''}
                              </p>
                            </div>
                            <div className="flex shrink-0 items-center gap-2.5 text-xs">
                              {ord.estimateTotalDisplay && (
                                <span className="font-mono font-semibold tabular-nums text-[#1f8286]">
                                  {ord.estimateTotalDisplay} DT
                                </span>
                              )}
                              <span
                                className={`font-medium ${
                                  ord.deliveryStatus === 'recu'
                                    ? 'text-[#1f8286]'
                                    : ord.deliveryStatus === 'envoye'
                                      ? 'text-emerald-700'
                                      : 'text-[#66798c]'
                                }`}
                              >
                                {ord.deliveryStatus === 'recu'
                                  ? 'Reçu · En cours'
                                  : ord.deliveryStatus === 'envoye'
                                    ? 'Envoyé'
                                    : 'Brouillon'}
                              </span>
                              <Eye
                                className={`h-3.5 w-3.5 transition-colors ${
                                  isPreviewOpen
                                    ? 'text-[#1f8286]'
                                    : 'text-[#8ea0b2] group-hover:text-[#1f8286]'
                                }`}
                                aria-hidden="true"
                              />
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {hoveredOrder &&
          previewPos &&
          typeof document !== 'undefined' &&
          createPortal(
            <div
              role="dialog"
              aria-label="Aperçu de la fiche envoyée au laboratoire"
              data-testid="order-slip-hover-preview"
              onMouseEnter={clearPreviewCloseTimer}
              onMouseLeave={scheduleClosePreview}
              style={{
                position: 'fixed',
                left: previewPos.left,
                top: previewPos.top,
                maxHeight: previewPos.maxHeight,
                width: 'min(404px, calc(100vw - 24px))',
              }}
              className="z-[90] flex flex-col overflow-hidden rounded-2xl border border-[#00a6c7]/45 bg-white shadow-[0_24px_60px_rgba(8,42,78,0.3)]"
            >
              <div className="flex items-center justify-between gap-2 bg-[#082a4e] px-3.5 py-2.5 text-white">
                <div className="flex min-w-0 items-center gap-2">
                  <FileText className="h-3.5 w-3.5 shrink-0 text-[#5cd0d5]" aria-hidden="true" />
                  <span className="truncate text-xs font-semibold">
                    Fiche envoyée au laboratoire
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      hoveredOrder.deliveryStatus === 'envoye'
                        ? 'bg-emerald-500/20 text-emerald-200'
                        : 'bg-white/15 text-white/85'
                    }`}
                  >
                    {hoveredOrder.deliveryStatus === 'envoye' ? 'Envoyé' : 'Manuel'}
                  </span>
                  <button
                    type="button"
                    onClick={closeOrderPreview}
                    aria-label="Fermer l’aperçu de la fiche"
                    className="rounded p-0.5 text-white/75 hover:bg-white/15 hover:text-white transition-colors cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
              <div className="overflow-y-auto bg-[#e8f1f6] p-2">
                <OrderSlipCard
                  data={
                    readCachedOrderSlip(hoveredOrder.id) ??
                    buildOrderSlipFromSavedOrder(hoveredOrder, {
                      requestTypeLabel:
                        REQUEST_LABELS[hoveredOrder.requestType] || hoveredOrder.requestType,
                      phone: profile?.phone || undefined,
                      email: user.email || undefined,
                      fallbackDoctorName: profile?.fullName || user.displayName || undefined,
                      fallbackClinicName: profile?.clinicName || undefined,
                    })
                  }
                  className="max-w-none shadow-sm"
                />
              </div>
            </div>,
            document.body
          )}
      </div>
    );
  }

  // Signed-out doctor login / signup / reset card — modernized & smoothly animated
  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMsg('Veuillez saisir une adresse e-mail valide.');
      return;
    }

    setBusy(true);
    try {
      if (mode === 'login') {
        await signInWithEmail(email, password);
      } else if (mode === 'register') {
        if (fullName.trim().length < 2) {
          setErrorMsg('Veuillez indiquer votre nom complet.');
          setBusy(false);
          return;
        }
        if (password.length < 6) {
          setErrorMsg('Le mot de passe doit contenir au moins 6 caractères.');
          setBusy(false);
          return;
        }
        await signUpWithEmail({ email, password, fullName, clinicName: '', phone });
      } else {
        await sendResetEmail(email);
        setInfoMsg('Un lien de réinitialisation a été envoyé à cette adresse e-mail.');
      }
    } catch (err) {
      setErrorMsg(mapAuthErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setBusy(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setErrorMsg(mapAuthErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setErrorMsg(null);
    setInfoMsg(null);
  };

  const activePillLayoutId = `${idBase}-mode-indicator`;

  return (
    <div id={anchorId} className={cardClass}>
      {/* Luminous brand accent hairline */}
      {!embedded && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#082A4E] via-[#3BB0B5] to-[#E5C17B]"
        />
      )}

      {/* Refined header zone */}
      <div
        className={`relative overflow-hidden ${
          embedded ? 'pb-5' : 'border-b border-[#EBF1F5] bg-gradient-to-br from-[#F4F8FB] via-white to-[#EEF7F7]/70 px-6 pb-5 pt-6 sm:px-7'
        }`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-[#3BB0B5]/12 blur-2xl"
        />

        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#082A4E] to-[#124578] text-[#5CD0D5] shadow-[0_10px_22px_-10px_rgba(8,42,78,0.55)]">
              <AnimatePresence mode="wait" initial={false}>
                {mode === 'reset' ? (
                  <motion.span
                    key="icon-reset"
                    initial={{ scale: 0.7, opacity: 0, rotate: -15 }}
                    animate={{ scale: 1, opacity: 1, rotate: 0 }}
                    exit={{ scale: 0.7, opacity: 0, rotate: 15 }}
                    transition={{ duration: 0.18, ease: PRECISION_EASE }}
                  >
                    <KeyRound className="h-5 w-5" aria-hidden="true" />
                  </motion.span>
                ) : mode === 'register' ? (
                  <motion.span
                    key="icon-register"
                    initial={{ scale: 0.7, opacity: 0, rotate: -10 }}
                    animate={{ scale: 1, opacity: 1, rotate: 0 }}
                    exit={{ scale: 0.7, opacity: 0, rotate: 10 }}
                    transition={{ duration: 0.18, ease: PRECISION_EASE }}
                  >
                    <UserPlus className="h-5 w-5" aria-hidden="true" />
                  </motion.span>
                ) : (
                  <motion.span
                    key="icon-login"
                    initial={{ scale: 0.7, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.7, opacity: 0 }}
                    transition={{ duration: 0.18, ease: PRECISION_EASE }}
                  >
                    <User className="h-5 w-5" aria-hidden="true" />
                  </motion.span>
                )}
              </AnimatePresence>
            </div>
            <div>
              <h3 className="font-display text-lg font-extrabold tracking-tight text-[#082a4e]">
                Espace praticien
              </h3>
              <p className="mt-0.5 max-w-sm text-xs leading-relaxed text-[#5C7084]">
                Créez un compte ou connectez-vous pour pré-remplir vos fiches et suivre vos commandes.
              </p>
            </div>
          </div>

          {/* Smooth sliding segmented control */}
          <div
            role="tablist"
            aria-label="Mode d’authentification"
            className="relative inline-flex self-start rounded-xl border border-[#DCE5EC] bg-[#EEF3F7]/90 p-1 shrink-0 shadow-[inset_0_1px_2px_rgba(8,42,78,0.05)]"
          >
            {(
              [
                { id: 'login', label: 'Connexion' },
                { id: 'register', label: 'Créer un compte' },
              ] as const
            ).map((tab) => {
              const isActive = mode === tab.id || (mode === 'reset' && tab.id === 'login');
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => switchMode(tab.id)}
                  className={`relative rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3BB0B5] ${
                    isActive ? 'text-white' : 'text-[#4A5D70] hover:text-[#082A4E]'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId={activePillLayoutId}
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className="absolute inset-0 rounded-lg bg-gradient-to-b from-[#0C3661] to-[#082A4E] shadow-[0_4px_12px_-4px_rgba(8,42,78,0.5)]"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Smooth form body */}
      <form
        onSubmit={handleAuthSubmit}
        noValidate
        className={embedded ? 'space-y-4 pt-1' : 'space-y-4 p-6 sm:p-7'}
      >
        <AnimatePresence initial={false}>
          {mode === 'register' && (
            <motion.div
              key="register-extra-fields"
              initial={{ opacity: 0, height: 0, y: -6 }}
              animate={{ opacity: 1, height: 'auto', y: 0 }}
              exit={{ opacity: 0, height: 0, y: -6 }}
              transition={{ duration: 0.26, ease: PRECISION_EASE }}
              className="overflow-hidden"
            >
              <div className="grid grid-cols-1 gap-3.5 pb-0.5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor={`${idBase}-name`}
                    className="mb-1.5 block text-xs font-semibold text-[#364A5E]"
                  >
                    Nom du praticien *
                  </label>
                  <div className="relative">
                    <User
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8EA0B2]"
                      aria-hidden="true"
                    />
                    <input
                      id={`${idBase}-name`}
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Dr. ..."
                      className={inputBaseClass}
                    />
                  </div>
                </div>
                <div>
                  <label
                    htmlFor={`${idBase}-phone`}
                    className="mb-1.5 block text-xs font-semibold text-[#364A5E]"
                  >
                    Téléphone
                  </label>
                  <div className="relative">
                    <Phone
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8EA0B2]"
                      aria-hidden="true"
                    />
                    <input
                      id={`${idBase}-phone`}
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="Ex. 20 000 000"
                      className={inputBaseClass}
                    />
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className={`grid grid-cols-1 gap-3.5 ${mode === 'reset' ? '' : 'sm:grid-cols-2'}`}>
          <div>
            <label
              htmlFor={`${idBase}-email`}
              className="mb-1.5 block text-xs font-semibold text-[#364A5E]"
            >
              Adresse e-mail *
            </label>
            <div className="relative">
              <Mail
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8EA0B2]"
                aria-hidden="true"
              />
              <input
                id={`${idBase}-email`}
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="docteur@cabinet.tn"
                className={inputBaseClass}
              />
            </div>
          </div>

          <AnimatePresence initial={false}>
            {mode !== 'reset' && (
              <motion.div
                key="password-field"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                transition={{ duration: 0.22, ease: PRECISION_EASE }}
              >
                <label
                  htmlFor={`${idBase}-password`}
                  className="mb-1.5 block text-xs font-semibold text-[#364A5E]"
                >
                  Mot de passe *
                </label>
                <div className="relative">
                  <Lock
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8EA0B2]"
                    aria-hidden="true"
                  />
                  <input
                    id={`${idBase}-password`}
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'register' ? '6 caractères minimum' : '••••••••'}
                    className={`${inputBaseClass} pr-10`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#8EA0B2] transition-colors hover:bg-[#EBF1F5] hover:text-[#082A4E] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3BB0B5]"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Feedback notices */}
        <AnimatePresence mode="wait">
          {errorMsg && (
            <motion.div
              key="auth-error"
              role="alert"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2, ease: PRECISION_EASE }}
              className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50/80 px-3.5 py-2.5 text-xs font-medium leading-relaxed text-red-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
              <span>{errorMsg}</span>
            </motion.div>
          )}
          {infoMsg && !errorMsg && (
            <motion.div
              key="auth-info"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2, ease: PRECISION_EASE }}
              className="flex items-start gap-2.5 rounded-xl border border-[#3BB0B5]/35 bg-[#3BB0B5]/[0.08] px-3.5 py-2.5 text-xs font-medium leading-relaxed text-[#17696D]"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1F8286]" aria-hidden="true" />
              <span>{infoMsg}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Actions row */}
        <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2.5">
            <motion.button
              type="submit"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.97 }}
              transition={{ duration: 0.16, ease: PRECISION_EASE }}
              disabled={busy}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#0C3661] to-[#082A4E] px-5 text-sm font-semibold text-white shadow-[0_10px_22px_-10px_rgba(8,42,78,0.65),inset_0_1px_0_rgba(255,255,255,0.16)] hover:from-[#124578] hover:to-[#0C3661] transition-all cursor-pointer disabled:opacity-60 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3BB0B5] focus-visible:ring-offset-2"
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              <span>
                {mode === 'login'
                  ? 'Se connecter'
                  : mode === 'register'
                    ? 'Créer mon compte'
                    : 'Envoyer le lien'}
              </span>
            </motion.button>

            <motion.button
              type="button"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.97 }}
              transition={{ duration: 0.16, ease: PRECISION_EASE }}
              disabled={busy}
              onClick={handleGoogleSignIn}
              className="inline-flex h-11 items-center justify-center gap-2.5 rounded-xl border border-[#DCE5EC] bg-white px-4 text-sm font-semibold text-[#1E2E3E] shadow-[0_2px_8px_-4px_rgba(8,42,78,0.1)] hover:border-[#3BB0B5]/60 hover:bg-[#F7FAFC] transition-all cursor-pointer disabled:opacity-60 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3BB0B5] focus-visible:ring-offset-2"
            >
              <GoogleMark />
              <span>Continuer avec Google</span>
            </motion.button>
          </div>

          {mode === 'login' ? (
            <button
              type="button"
              onClick={() => switchMode('reset')}
              className="self-start text-xs font-semibold text-[#1F8286] hover:text-[#082A4E] underline-offset-4 hover:underline transition-colors cursor-pointer sm:self-center whitespace-nowrap"
            >
              Mot de passe oublié ?
            </button>
          ) : mode === 'reset' ? (
            <button
              type="button"
              onClick={() => switchMode('login')}
              className="self-start text-xs font-semibold text-[#1F8286] hover:text-[#082A4E] underline-offset-4 hover:underline transition-colors cursor-pointer sm:self-center whitespace-nowrap"
            >
              Retour à la connexion
            </button>
          ) : null}
        </div>
      </form>
    </div>
  );
}
