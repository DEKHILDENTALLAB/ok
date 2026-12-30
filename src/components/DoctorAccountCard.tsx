import { type FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  FileText,
  History,
  Loader2,
  LogOut,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { mapAuthErrorMessage, type SavedOrderSummary, useAuth } from '../context/AuthContext';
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

interface DoctorAccountCardProps {
  embedded?: boolean;
}

export function DoctorAccountCard({ embedded = false }: DoctorAccountCardProps) {
  const idBase = embedded ? 'modal-auth' : 'auth';
  const anchorId = embedded ? undefined : 'espace-praticien';
  const cardClass = embedded
    ? 'bg-white'
    : 'scroll-mt-24 mb-6 rounded-xl border border-[#dce5ec] bg-white';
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

  if (!authReady) {
    return (
      <div
        id={anchorId}
        className={`${cardClass} ${embedded ? 'p-1' : 'p-5'} text-sm text-[#66798c]`}
      >
        Chargement de l’espace praticien…
      </div>
    );
  }

  // Signed-in doctor dashboard box (immediately accessible even if Firebase verification email is delayed/filtered)
  if (user) {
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
      <div id={anchorId} className={`${cardClass} overflow-hidden`}>
        <div className="flex flex-wrap items-center justify-between gap-4 bg-[#f4f7f9] px-5 py-4">
          <div className="flex items-center gap-3 min-w-0">
            <UserCheck className="h-5 w-5 shrink-0 text-[#1f8286]" aria-hidden="true" />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-[#082a4e]">
                {profile?.fullName || user.displayName || 'Praticien connecté'}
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
              className="inline-flex items-center gap-1 rounded-md border border-[#dce5ec] bg-white px-2.5 py-1.5 text-xs font-medium text-[#082a4e] hover:bg-[#ebf1f5] transition-colors cursor-pointer whitespace-nowrap"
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
              className="inline-flex items-center gap-1 rounded-md border border-[#dce5ec] bg-white px-2.5 py-1.5 text-xs font-medium text-[#082a4e] hover:bg-[#ebf1f5] transition-colors cursor-pointer whitespace-nowrap"
            >
              <History className="h-3.5 w-3.5 text-[#1f8286]" aria-hidden="true" />
              <span>Mes commandes ({orders.length})</span>
            </button>

            {isAdmin && (
              <a
                href="#admin"
                className="inline-flex items-center gap-1 rounded-md border border-[#1f8286]/40 bg-[#1f8286]/10 px-2.5 py-1.5 text-xs font-semibold text-[#082a4e] hover:bg-[#1f8286]/20 transition-colors whitespace-nowrap"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-[#1f8286]" aria-hidden="true" />
                <span>Espace Admin</span>
              </a>
            )}

            <button
              type="button"
              onClick={() => void logout()}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-xs font-medium text-[#66798c] hover:text-red-700 transition-colors cursor-pointer whitespace-nowrap"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Quitter</span>
            </button>
          </div>
        </div>

        {!user.emailVerified && (
          <div className="border-t border-[#dce5ec] bg-[#3bb0b5]/[0.06] px-5 py-3 text-xs text-[#4a5d70]">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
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
                  className="inline-flex items-center gap-1 rounded border border-[#dce5ec] bg-white px-2.5 py-1 text-[11px] font-medium text-[#082a4e] hover:bg-[#f4f7f9] transition-colors cursor-pointer disabled:opacity-60"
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
                  className="inline-flex items-center gap-1 rounded border border-[#dce5ec] bg-white px-2.5 py-1 text-[11px] font-medium text-[#082a4e] hover:bg-[#f4f7f9] transition-colors cursor-pointer disabled:opacity-60"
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
                  className="inline-flex items-center gap-1 rounded bg-[#082a4e] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#0f3b69] transition-colors cursor-pointer disabled:opacity-60"
                >
                  <span>Continuer avec Google</span>
                </button>
              </div>
            </div>
            {infoMsg && <p className="mt-1.5 text-[11px] font-medium text-[#1f8286]">{infoMsg}</p>}
            {errorMsg && !showProfileForm && (
              <p className="mt-1.5 text-[11px] font-medium text-red-700">{errorMsg}</p>
            )}
          </div>
        )}

        {showProfileForm && (
          <form onSubmit={handleSaveProfile} className="border-t border-[#dce5ec] p-5 space-y-4">
            <p className="text-xs text-[#66798c]">
              Ces coordonnées pré-remplissent automatiquement vos prochaines commandes.
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-[#4a5d70]">Nom du praticien</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="mt-1 h-9 w-full rounded-md border border-[#dce5ec] bg-white px-2.5 text-sm text-[#152536] focus:border-[#082a4e] focus:outline-none focus:ring-2 focus:ring-[#3bb0b5]/30"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4a5d70]">Cabinet</label>
                <input
                  type="text"
                  value={editClinic}
                  onChange={(e) => setEditClinic(e.target.value)}
                  className="mt-1 h-9 w-full rounded-md border border-[#dce5ec] bg-white px-2.5 text-sm text-[#152536] focus:border-[#082a4e] focus:outline-none focus:ring-2 focus:ring-[#3bb0b5]/30"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4a5d70]">Téléphone</label>
                <input
                  type="tel"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className="mt-1 h-9 w-full rounded-md border border-[#dce5ec] bg-white px-2.5 text-sm text-[#152536] focus:border-[#082a4e] focus:outline-none focus:ring-2 focus:ring-[#3bb0b5]/30"
                />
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
              <button
                type="submit"
                disabled={savingProfile}
                className="inline-flex items-center gap-2 rounded-md bg-[#082a4e] px-4 py-2 text-xs font-medium text-white hover:bg-[#0f3b69] transition-colors cursor-pointer disabled:opacity-60"
              >
                {savingProfile ? 'Enregistrement…' : 'Enregistrer'}
              </button>
            </div>
          </form>
        )}

        {showHistory && (
          <div className="border-t border-[#dce5ec] p-5">
            {loadingOrders ? (
              <p className="text-xs text-[#66798c]">Chargement de l’historique…</p>
            ) : orders.length === 0 ? (
              <p className="text-sm text-[#66798c]">
                Aucune commande enregistrée pour le moment. Vos prochains envois apparaîtront ici.
              </p>
            ) : (
              <>
                <p className="mb-2 text-[11px] text-[#66798c]">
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
                        className={`group flex cursor-pointer flex-col gap-1 rounded-md px-2 py-3 transition-colors focus:outline-none focus:ring-2 focus:ring-[#3bb0b5]/40 sm:flex-row sm:items-center sm:justify-between ${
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
                            className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                              ord.deliveryStatus === 'envoye'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-[#f4f7f9] text-[#4a5d70]'
                            }`}
                          >
                            {ord.deliveryStatus === 'envoye' ? 'Envoyé' : 'Brouillon'}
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
        )}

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
              className="z-[90] flex flex-col overflow-hidden rounded-xl border border-[#00a6c7]/45 bg-white shadow-[0_20px_50px_rgba(8,42,78,0.28)]"
            >
              <div className="flex items-center justify-between gap-2 bg-[#082a4e] px-3 py-2 text-white">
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

  // Signed-out doctor login / signup box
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

  return (
    <div id={anchorId} className={`${cardClass} ${embedded ? 'p-1' : 'p-5 sm:p-6'}`}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5">
          <UserPlus className="mt-0.5 h-5 w-5 shrink-0 text-[#1f8286]" aria-hidden="true" />
          <div>
            <h3 className="text-base font-bold text-[#082a4e]">Espace praticien</h3>
            <p className="text-xs text-[#66798c]">
              Créez un compte ou connectez-vous pour pré-remplir vos fiches et suivre vos commandes.
            </p>
          </div>
        </div>

        <div className="inline-flex self-start rounded-md border border-[#dce5ec] bg-[#f4f7f9] p-0.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setErrorMsg(null);
              setInfoMsg(null);
            }}
            className={`rounded px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'login' ? 'bg-[#082a4e] text-white' : 'text-[#4a5d70] hover:text-[#082a4e]'
            }`}
          >
            Connexion
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setErrorMsg(null);
              setInfoMsg(null);
            }}
            className={`rounded px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'register' ? 'bg-[#082a4e] text-white' : 'text-[#4a5d70] hover:text-[#082a4e]'
            }`}
          >
            Créer un compte
          </button>
        </div>
      </div>

      <form onSubmit={handleAuthSubmit} noValidate className="mt-5 space-y-3.5">
        {mode === 'register' && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor={`${idBase}-name`} className="block text-xs font-medium text-[#4a5d70]">
                Nom du praticien *
              </label>
              <input
                id={`${idBase}-name`}
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Dr. ..."
                className="mt-1 h-9 w-full rounded-md border border-[#dce5ec] bg-white px-2.5 text-sm text-[#152536] placeholder:text-[#8ea0b2] focus:border-[#082a4e] focus:outline-none focus:ring-2 focus:ring-[#3bb0b5]/30"
              />
            </div>
            <div>
              <label htmlFor={`${idBase}-phone`} className="block text-xs font-medium text-[#4a5d70]">
                Téléphone
              </label>
              <input
                id={`${idBase}-phone`}
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Ex. 20 000 000"
                className="mt-1 h-9 w-full rounded-md border border-[#dce5ec] bg-white px-2.5 text-sm text-[#152536] placeholder:text-[#8ea0b2] focus:border-[#082a4e] focus:outline-none focus:ring-2 focus:ring-[#3bb0b5]/30"
              />
            </div>
          </div>
        )}

        <div className={`grid grid-cols-1 gap-3 ${mode === 'reset' ? '' : 'sm:grid-cols-2'}`}>
          <div>
            <label htmlFor={`${idBase}-email`} className="block text-xs font-medium text-[#4a5d70]">
              Adresse e-mail *
            </label>
            <input
              id={`${idBase}-email`}
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="docteur@cabinet.tn"
              className="mt-1 h-9 w-full rounded-md border border-[#dce5ec] bg-white px-2.5 text-sm text-[#152536] placeholder:text-[#8ea0b2] focus:border-[#082a4e] focus:outline-none focus:ring-2 focus:ring-[#3bb0b5]/30"
            />
          </div>

          {mode !== 'reset' && (
            <div>
              <label htmlFor={`${idBase}-password`} className="block text-xs font-medium text-[#4a5d70]">
                Mot de passe *
              </label>
              <input
                id={`${idBase}-password`}
                type="password"
                required
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'register' ? '6 caractères minimum' : '••••••••'}
                className="mt-1 h-9 w-full rounded-md border border-[#dce5ec] bg-white px-2.5 text-sm text-[#152536] placeholder:text-[#8ea0b2] focus:border-[#082a4e] focus:outline-none focus:ring-2 focus:ring-[#3bb0b5]/30"
              />
            </div>
          )}
        </div>

        {errorMsg && (
          <p role="alert" className="text-xs font-medium leading-relaxed text-red-700">
            {errorMsg}
          </p>
        )}
        {infoMsg && <p className="text-xs font-medium text-[#1f8286]">{infoMsg}</p>}

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-[#082a4e] px-4 py-2 text-xs font-medium text-white hover:bg-[#0f3b69] transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
            <span>
              {mode === 'login'
                ? 'Se connecter'
                : mode === 'register'
                  ? 'Créer mon compte'
                  : 'Envoyer le lien'}
            </span>
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={handleGoogleSignIn}
            className="inline-flex items-center justify-center gap-2 rounded-md border border-[#dce5ec] bg-white px-4 py-2 text-xs font-medium text-[#082a4e] hover:bg-[#f4f7f9] transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            <span>Continuer avec Google</span>
          </button>

          {mode === 'login' ? (
            <button
              type="button"
              onClick={() => {
                setMode('reset');
                setErrorMsg(null);
                setInfoMsg(null);
              }}
              className="ml-auto text-xs font-medium text-[#66798c] hover:text-[#082a4e] underline underline-offset-2 cursor-pointer"
            >
              Mot de passe oublié ?
            </button>
          ) : mode === 'reset' ? (
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMsg(null);
                setInfoMsg(null);
              }}
              className="ml-auto text-xs font-medium text-[#66798c] hover:text-[#082a4e] underline underline-offset-2 cursor-pointer"
            >
              Retour à la connexion
            </button>
          ) : null}
        </div>
      </form>
    </div>
  );
}
