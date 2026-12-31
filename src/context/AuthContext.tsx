import {
  type ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  type User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  logFirestoreError,
} from '../lib/firebase';
import { saveCachedOrderSlip, type OrderSlipData } from '../utils/orderSlip';

export interface DoctorProfile {
  uid: string;
  email: string;
  fullName: string;
  clinicName: string;
  phone: string;
}

export const ADMIN_EMAILS = ['dekhiljasser50@gmail.com', 'labodekhil@gmail.com'] as const;

export interface SavedOrderSummary {
  id: string;
  ownerId?: string;
  doctorName: string;
  clinicName?: string;
  patientName?: string;
  requestType: 'decouverte' | 'devis' | 'empreinte' | 'reparation' | 'renseignement';
  selectedTeeth: string[];
  shadeCode?: string;
  estimateSummary?: string;
  estimateTotalDisplay?: string;
  attachmentNames: string[];
  deliveryStatus: 'envoye' | 'manuel' | 'recu';
  createdAtMs: number;
}

export interface NewOrderPayload {
  doctorName: string;
  clinicName: string;
  patientName: string;
  requestType: SavedOrderSummary['requestType'];
  selectedTeeth: string[];
  shadeCode: string;
  estimateSummary: string;
  estimateTotalDisplay: string;
  attachmentNames: string[];
  deliveryStatus: 'envoye' | 'manuel';
}

interface AuthContextValue {
  authReady: boolean;
  user: User | null;
  profile: DoctorProfile | null;
  orders: SavedOrderSummary[];
  isAdmin: boolean;
  checkingAdmin: boolean;
  loadingProfile: boolean;
  loadingOrders: boolean;
  verificationSendState: 'idle' | 'sending' | 'sent' | 'error';
  verificationError: string | null;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (params: {
    email: string;
    password: string;
    fullName: string;
    clinicName: string;
    phone: string;
  }) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  sendResetEmail: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshUser: () => Promise<boolean>;
  saveProfileDetails: (params: {
    fullName: string;
    clinicName: string;
    phone: string;
  }) => Promise<void>;
  recordOrder: (payload: NewOrderPayload, slipSnapshot?: OrderSlipData) => Promise<void>;
  refreshOrders: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const PENDING_SIGNUP_STORAGE = 'dekhil-pending-doctor-profile-v1';

export function mapAuthErrorMessage(error: unknown): string {
  const code =
    error && typeof error === 'object' && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/user-not-found':
    case 'auth/wrong-password':
      return 'Adresse e-mail ou mot de passe incorrect.';
    case 'auth/invalid-email':
      return 'Veuillez saisir une adresse e-mail valide.';
    case 'auth/email-already-in-use':
      return 'Un compte existe déjà avec cette adresse e-mail.';
    case 'auth/weak-password':
      return 'Le mot de passe doit contenir au moins 6 caractères.';
    case 'auth/too-many-requests':
      return 'Trop de tentatives. Patientez quelques minutes avant de réessayer.';
    case 'auth/popup-closed-by-user':
      return 'Connexion annulée.';
    case 'auth/operation-not-allowed':
      return 'La connexion par e-mail/mot de passe doit être activée dans la console Firebase (Authentication → Sign-in method → Email/Password). En attendant, utilisez Google.';
    case 'auth/unauthorized-continue-uri':
    case 'auth/invalid-continue-uri':
    case 'auth/missing-continue-uri':
      return 'Le domaine actuel n’est pas autorisé dans Firebase (Authentication → Settings → Domaines autorisés).';
    case 'auth/network-request-failed':
      return 'Problème réseau lors de la communication avec Firebase. Vérifiez votre connexion.';
    case 'auth/quota-exceeded':
      return 'Quota d’envoi d’e-mails temporairement atteint. Réessayez plus tard ou connectez-vous avec Google.';
    default:
      return code
        ? `Erreur d’authentification (${code}). Veuillez réessayer.`
        : 'Une erreur est survenue lors de l’authentification. Veuillez réessayer.';
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<DoctorProfile | null>(null);
  const [orders, setOrders] = useState<SavedOrderSummary[]>([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingAdmin, setCheckingAdmin] = useState(false);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [verificationSendState, setVerificationSendState] = useState<
    'idle' | 'sending' | 'sent' | 'error'
  >('idle');
  const [verificationError, setVerificationError] = useState<string | null>(null);
  const inFlightProfileSyncRef = useRef<Map<string, Promise<void>>>(new Map());

  const loadOrdersForUser = useCallback(async (uid: string) => {
    setLoadingOrders(true);
    const path = 'orders';
    try {
      const q = query(
        collection(db, path),
        where('ownerId', '==', uid),
        orderBy('createdAt', 'desc'),
        limit(25)
      );
      const snap = await getDocs(q);
      const items: SavedOrderSummary[] = snap.docs.map((d) => {
        const data = d.data() as Record<string, unknown>;
        const ts = data.createdAt as { toMillis?: () => number } | undefined;
        return {
          id: d.id,
          ownerId: typeof data.ownerId === 'string' ? data.ownerId : undefined,
          doctorName: String(data.doctorName || ''),
          clinicName: typeof data.clinicName === 'string' ? data.clinicName : undefined,
          patientName: typeof data.patientName === 'string' ? data.patientName : undefined,
          requestType: (data.requestType as SavedOrderSummary['requestType']) || 'devis',
          selectedTeeth: Array.isArray(data.selectedTeeth)
            ? data.selectedTeeth.filter((t): t is string => typeof t === 'string')
            : [],
          shadeCode: typeof data.shadeCode === 'string' ? data.shadeCode : undefined,
          estimateSummary:
            typeof data.estimateSummary === 'string' ? data.estimateSummary : undefined,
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
      });
      setOrders(items);
    } catch (err) {
      // Missing composite index fallback: retry unordered bounded query cleanly
      if (err instanceof Error && err.message.includes('requires an index')) {
        try {
          const fallbackQ = query(
            collection(db, path),
            where('ownerId', '==', uid),
            limit(25)
          );
          const snap = await getDocs(fallbackQ);
          const items: SavedOrderSummary[] = snap.docs
            .map((d) => {
              const data = d.data() as Record<string, unknown>;
              const ts = data.createdAt as { toMillis?: () => number } | undefined;
              return {
                id: d.id,
                ownerId: typeof data.ownerId === 'string' ? data.ownerId : undefined,
                doctorName: String(data.doctorName || ''),
                clinicName: typeof data.clinicName === 'string' ? data.clinicName : undefined,
                patientName: typeof data.patientName === 'string' ? data.patientName : undefined,
                requestType: (data.requestType as SavedOrderSummary['requestType']) || 'devis',
                selectedTeeth: Array.isArray(data.selectedTeeth)
                  ? data.selectedTeeth.filter((t): t is string => typeof t === 'string')
                  : [],
                shadeCode: typeof data.shadeCode === 'string' ? data.shadeCode : undefined,
                estimateSummary:
                  typeof data.estimateSummary === 'string' ? data.estimateSummary : undefined,
                estimateTotalDisplay:
                  typeof data.estimateTotalDisplay === 'string'
                    ? data.estimateTotalDisplay
                    : undefined,
                attachmentNames: Array.isArray(data.attachmentNames)
                  ? data.attachmentNames.filter((t): t is string => typeof t === 'string')
                  : [],
                deliveryStatus:
                  data.deliveryStatus === 'recu'
                    ? ('recu' as const)
                    : data.deliveryStatus === 'envoye'
                      ? ('envoye' as const)
                      : ('manuel' as const),
                createdAtMs: ts?.toMillis ? ts.toMillis() : Date.now(),
              };
            })
            .sort((a, b) => b.createdAtMs - a.createdAtMs);
          setOrders(items);
          return;
        } catch (fallbackErr) {
          handleFirestoreError(fallbackErr, OperationType.LIST, path);
        }
      }
      handleFirestoreError(err, OperationType.LIST, path);
    } finally {
      setLoadingOrders(false);
    }
  }, []);

  const ensureAndLoadProfile = useCallback(
    async (currentUser: User) => {
      const existingPromise = inFlightProfileSyncRef.current.get(currentUser.uid);
      if (existingPromise) {
        return existingPromise;
      }

      const task = (async () => {
        setLoadingProfile(true);
        const docPath = `users/${currentUser.uid}`;
        let operation: OperationType = OperationType.GET;
        let profileSynced = false;
        try {
          const ref = doc(db, 'users', currentUser.uid);
          const snap = await getDoc(ref);

          if (snap.exists()) {
            const data = snap.data() as Record<string, unknown>;
            setProfile({
              uid: currentUser.uid,
              email: String(data.email || currentUser.email || '').trim().toLowerCase(),
              fullName: String(data.fullName || currentUser.displayName || ''),
              clinicName: typeof data.clinicName === 'string' ? data.clinicName : '',
              phone: typeof data.phone === 'string' ? data.phone : '',
            });
            profileSynced = true;
          } else {
            let pending: { fullName?: string; clinicName?: string; phone?: string } = {};
            try {
              const raw = window.localStorage.getItem(PENDING_SIGNUP_STORAGE);
              if (raw) {
                pending = JSON.parse(raw) as typeof pending;
                window.localStorage.removeItem(PENDING_SIGNUP_STORAGE);
              }
            } catch {
              // Ignore localStorage parse errors
            }

            const fallbackName = (
              pending.fullName ||
              currentUser.displayName ||
              (currentUser.email ? currentUser.email.split('@')[0] : 'Praticien')
            )
              .trim()
              .slice(0, 120);
            const safeName = fallbackName.length >= 2 ? fallbackName : 'Praticien';
            const safeEmail = (currentUser.email || '').trim().toLowerCase().slice(0, 160);
            const safeClinic = (pending.clinicName || '').trim().slice(0, 140);
            const safePhone = (pending.phone || '').trim().slice(0, 40);

            if (safeEmail) {
              operation = OperationType.CREATE;
              await setDoc(ref, {
                uid: currentUser.uid,
                email: safeEmail,
                fullName: safeName,
                clinicName: safeClinic,
                phone: safePhone,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            }

            setProfile({
              uid: currentUser.uid,
              email: safeEmail,
              fullName: safeName,
              clinicName: safeClinic,
              phone: safePhone,
            });
            profileSynced = true;
          }
        } catch (err) {
          logFirestoreError(err, operation, docPath);
        } finally {
          setLoadingProfile(false);
          inFlightProfileSyncRef.current.delete(currentUser.uid);
        }

        if (profileSynced) {
          try {
            await loadOrdersForUser(currentUser.uid);
          } catch {
            // Structured error already logged by loadOrdersForUser
          }
        }
      })();

      inFlightProfileSyncRef.current.set(currentUser.uid, task);
      return task;
    },
    [loadOrdersForUser]
  );

  const verifyAdminRole = useCallback(async (currentUser: User) => {
    const normalizedEmail = (currentUser.email || '').trim().toLowerCase();
    const isBootstrappedAdmin =
      currentUser.emailVerified &&
      (ADMIN_EMAILS as readonly string[]).includes(normalizedEmail);

    if (isBootstrappedAdmin) {
      setIsAdmin(true);
      setCheckingAdmin(false);
      return;
    }

    setCheckingAdmin(true);
    try {
      const adminSnap = await getDoc(doc(db, 'admins', currentUser.uid));
      setIsAdmin(adminSnap.exists());
    } catch {
      // Non-admin or rules not yet deployed — safely fail closed
      setIsAdmin(false);
    } finally {
      setCheckingAdmin(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (currentUser) {
        void verifyAdminRole(currentUser);
        void ensureAndLoadProfile(currentUser);
      } else {
        setProfile(null);
        setOrders([]);
        setIsAdmin(false);
        setCheckingAdmin(false);
      }
    });
    return unsubscribe;
  }, [ensureAndLoadProfile, verifyAdminRole]);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  }, []);

  const signUpWithEmail = useCallback(
    async ({
      email,
      password,
      fullName,
      clinicName,
      phone,
    }: {
      email: string;
      password: string;
      fullName: string;
      clinicName: string;
      phone: string;
    }) => {
      try {
        window.localStorage.setItem(
          PENDING_SIGNUP_STORAGE,
          JSON.stringify({
            fullName: fullName.trim().slice(0, 120),
            clinicName: clinicName.trim().slice(0, 140),
            phone: phone.trim().slice(0, 40),
          })
        );
      } catch {
        // Ignore storage errors
      }

      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      if (fullName.trim()) {
        try {
          await updateProfile(cred.user, { displayName: fullName.trim().slice(0, 120) });
        } catch {
          // Profile display name update failure must not block verification email sending
        }
      }

      setVerificationSendState('sending');
      setVerificationError(null);
      try {
        await sendEmailVerification(cred.user);
        setVerificationSendState('sent');
      } catch (err) {
        // Non-blocking: account remains immediately usable even if Firebase SMTP fails or is throttled
        setVerificationSendState('error');
        setVerificationError(mapAuthErrorMessage(err));
      }
    },
    []
  );

  const signInWithGoogle = useCallback(async () => {
    await signInWithPopup(auth, googleProvider);
  }, []);

  const sendResetEmail = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const resendVerificationEmail = useCallback(async () => {
    if (!auth.currentUser || auth.currentUser.emailVerified) return;
    setVerificationSendState('sending');
    setVerificationError(null);
    try {
      await sendEmailVerification(auth.currentUser);
      setVerificationSendState('sent');
    } catch (err) {
      const mapped = mapAuthErrorMessage(err);
      setVerificationSendState('error');
      setVerificationError(mapped);
      throw err;
    }
  }, []);

  const refreshUser = useCallback(async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    await auth.currentUser.reload();
    await auth.currentUser.getIdToken(true);
    const reloaded = auth.currentUser;
    setUser(reloaded);
    await verifyAdminRole(reloaded);
    await ensureAndLoadProfile(reloaded);
    return reloaded.emailVerified;
  }, [ensureAndLoadProfile, verifyAdminRole]);

  const saveProfileDetails = useCallback(
    async ({
      fullName,
      clinicName,
      phone,
    }: {
      fullName: string;
      clinicName: string;
      phone: string;
    }) => {
      const current = auth.currentUser;
      if (!current) return;

      const safeName = fullName.trim().slice(0, 120);
      const safeClinic = clinicName.trim().slice(0, 140);
      const safePhone = phone.trim().slice(0, 40);
      if (safeName.length < 2) {
        throw new Error('Le nom du praticien doit contenir au moins 2 caractères.');
      }

      const docPath = `users/${current.uid}`;
      try {
        const ref = doc(db, 'users', current.uid);
        await updateDoc(ref, {
          fullName: safeName,
          clinicName: safeClinic,
          phone: safePhone,
          updatedAt: serverTimestamp(),
        });
        setProfile({
          uid: current.uid,
          email: current.email || '',
          fullName: safeName,
          clinicName: safeClinic,
          phone: safePhone,
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, docPath);
      }
    },
    []
  );

  const recordOrder = useCallback(
    async (payload: NewOrderPayload, slipSnapshot?: OrderSlipData) => {
      const current = auth.currentUser;
      if (!current) return;

      const safeId = `ord_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
      const docPath = `orders/${safeId}`;
      try {
        await setDoc(doc(db, 'orders', safeId), {
          ownerId: current.uid,
          doctorName: payload.doctorName.trim().slice(0, 120),
          clinicName: payload.clinicName.trim().slice(0, 140),
          patientName: payload.patientName.trim().slice(0, 120),
          requestType: payload.requestType,
          selectedTeeth: payload.selectedTeeth.slice(0, 32),
          shadeCode: payload.shadeCode.trim().slice(0, 20),
          estimateSummary: payload.estimateSummary.trim().slice(0, 1000),
          estimateTotalDisplay: payload.estimateTotalDisplay.trim().slice(0, 32),
          attachmentNames: payload.attachmentNames.slice(0, 15).map((n) => n.slice(0, 120)),
          deliveryStatus: payload.deliveryStatus,
          createdAt: serverTimestamp(),
        });
        if (slipSnapshot) {
          saveCachedOrderSlip(safeId, slipSnapshot);
        }
        await loadOrdersForUser(current.uid);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, docPath);
      }
    },
    [loadOrdersForUser]
  );

  const refreshOrders = useCallback(async () => {
    const current = auth.currentUser;
    if (current) {
      await loadOrdersForUser(current.uid);
    }
  }, [loadOrdersForUser]);

  const logout = useCallback(async () => {
    setVerificationSendState('idle');
    setVerificationError(null);
    await signOut(auth);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        authReady,
        user,
        profile,
        orders,
        isAdmin,
        checkingAdmin,
        loadingProfile,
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
        recordOrder,
        refreshOrders,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
