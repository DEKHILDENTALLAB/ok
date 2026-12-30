import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { DoctorAccountCard } from './DoctorAccountCard';
import { PRECISION_EASE } from './MotionPrimitives';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AuthModal({ isOpen, onClose }: AuthModalProps) {
  const { user } = useAuth();
  const wasVerifiedRef = useRef(false);

  // Close automatically when a doctor completes login / registration inside the modal
  useEffect(() => {
    const isSignedIn = Boolean(user);
    if (isOpen && isSignedIn && !wasVerifiedRef.current) {
      onClose();
    }
    wasVerifiedRef.current = isSignedIn;
  }, [isOpen, user, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    wasVerifiedRef.current = Boolean(user);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose, user]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="auth-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: PRECISION_EASE }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#082a4e]/45 p-4 backdrop-blur-[3px]"
          role="dialog"
          aria-modal="true"
          aria-label="Espace praticien — Connexion"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              onClose();
            }
          }}
        >
          <motion.div
            key="auth-modal-panel"
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.26, ease: PRECISION_EASE }}
            className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-xl border border-[#dce5ec] bg-white p-5 sm:p-6 shadow-2xl"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer la fenêtre de connexion"
              className="absolute right-3.5 top-3.5 inline-flex h-8 w-8 items-center justify-center rounded-md text-[#66798c] hover:bg-[#f4f7f9] hover:text-[#082a4e] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3bb0b5]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>

            <div className="pr-8">
              <DoctorAccountCard embedded />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
