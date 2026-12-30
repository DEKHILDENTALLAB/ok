import { useState } from 'react';
import { AnimatePresence, motion, useScroll, useSpring } from 'framer-motion';
import { LogIn, Menu, ShieldCheck, UserCheck, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { LAB_INFO } from '../data/catalog';
import { PRECISION_EASE } from './MotionPrimitives';

const NAV_LINKS = [
  { href: '#prestations', label: 'Réalisations' },
  { href: '#collaboration', label: 'Collaboration' },
  { href: '#tarifs', label: 'Tarifs' },
  { href: '#engagement', label: 'Atelier' },
  { href: '#contact', label: 'Contact' },
] as const;

interface NavbarProps {
  onOpenQuote: () => void;
  onOpenLogin: () => void;
  onOpenAccount: () => void;
  onOpenAdmin: () => void;
}

export function Navbar({ onOpenQuote, onOpenLogin, onOpenAccount, onOpenAdmin }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, profile, isAdmin } = useAuth();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 34,
    restDelta: 0.001,
  });

  const isSignedIn = Boolean(user);
  const accountLabel = user
    ? profile?.fullName?.trim() || user.displayName?.trim() || 'Mon compte'
    : 'Mon compte';

  const handleLinkClick = () => {
    setMobileOpen(false);
  };

  const handleQuoteClick = () => {
    setMobileOpen(false);
    onOpenQuote();
  };

  const handleAuthClick = () => {
    setMobileOpen(false);
    if (isSignedIn) {
      onOpenAccount();
    } else {
      onOpenLogin();
    }
  };

  return (
    <motion.header
      initial={{ y: -14, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.4, ease: PRECISION_EASE }}
      className="sticky top-0 z-40 border-b border-[#DCE5EC] bg-white/92 backdrop-blur-md"
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 lg:gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line brand mark + wordmark */}
        <a
          href="#accueil"
          className="inline-flex items-center gap-2.5 font-display text-lg font-extrabold tracking-tight text-[#082A4E] whitespace-nowrap shrink-0 transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3BB0B5] focus-visible:ring-offset-2 rounded-sm"
        >
          <img
            src={LAB_INFO.logoUrl}
            alt=""
            aria-hidden="true"
            className="h-8 w-8 rounded-md object-contain"
            referrerPolicy="no-referrer"
          />
          <span>{LAB_INFO.name}</span>
        </a>

        {/* Zone 2: Concise single-line nav links */}
        <nav aria-label="Navigation principale" className="hidden md:flex items-center gap-5 lg:gap-7">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="relative py-1 text-sm font-medium text-[#4A5D70] hover:text-[#082A4E] transition-colors whitespace-nowrap shrink-0 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3BB0B5] rounded-sm"
            >
              <span>{link.label}</span>
              <span
                className="pointer-events-none absolute inset-x-0 -bottom-0.5 h-0.5 origin-left scale-x-0 rounded-full bg-[#3BB0B5] transition-transform duration-200 ease-out group-hover:scale-x-100"
                aria-hidden="true"
              />
            </a>
          ))}
        </nav>

        {/* Zone 3: Admin shortcut + Account login + primary action (plus mobile toggle) */}
        <div className="flex items-center gap-2.5 shrink-0">
          {isAdmin && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={() => {
                setMobileOpen(false);
                onOpenAdmin();
              }}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-md border border-[#1F8286]/40 bg-[#1F8286]/10 px-3 py-2 text-sm font-semibold text-[#082A4E] hover:bg-[#1F8286]/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3BB0B5] focus-visible:ring-offset-2"
            >
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#1F8286]" aria-hidden="true" />
              <span>Admin</span>
            </motion.button>
          )}
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={handleAuthClick}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#DCE5EC] bg-white px-3 py-2 text-sm font-medium text-[#082A4E] hover:bg-[#F4F7F9] hover:border-[#B9CBD8] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3BB0B5] focus-visible:ring-offset-2"
          >
            {isSignedIn ? (
              <>
                <UserCheck className="h-4 w-4 shrink-0 text-[#1F8286]" aria-hidden="true" />
                <span className="max-w-[130px] truncate">{accountLabel}</span>
              </>
            ) : (
              <>
                <LogIn className="h-4 w-4 shrink-0 text-[#1F8286]" aria-hidden="true" />
                <span>Connexion</span>
              </>
            )}
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={handleQuoteClick}
            className="hidden sm:inline-flex items-center justify-center rounded-md bg-[#082A4E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0F3B69] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3BB0B5] focus-visible:ring-offset-2"
          >
            Demander un devis
          </motion.button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
            className="inline-flex md:hidden h-10 w-10 items-center justify-center rounded-md border border-[#DCE5EC] text-[#082A4E] hover:bg-[#F4F7F9] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3BB0B5]"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Hairline scroll progress indicator */}
      <motion.div
        style={{ scaleX }}
        className="pointer-events-none absolute inset-x-0 -bottom-px h-[2px] origin-left bg-gradient-to-r from-[#082A4E] via-[#1F8286] to-[#3BB0B5]"
        aria-hidden="true"
      />

      {/* Animated mobile navigation drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            key="mobile-drawer"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: PRECISION_EASE }}
            className="md:hidden border-t border-[#DCE5EC] bg-white px-4 pb-5 pt-3 shadow-lg"
          >
            <nav aria-label="Navigation mobile" className="flex flex-col divide-y divide-[#EBF1F5]">
              {NAV_LINKS.map((link, idx) => (
                <motion.a
                  key={link.href}
                  href={link.href}
                  onClick={handleLinkClick}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.22, delay: idx * 0.04, ease: PRECISION_EASE }}
                  className="py-3 text-base font-medium text-[#1E2E3E] hover:text-[#1F8286] transition-colors"
                >
                  {link.label}
                </motion.a>
              ))}
            </nav>
            <div className="mt-4 flex flex-col gap-2.5">
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenAdmin();
                  }}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-[#1F8286]/40 bg-[#1F8286]/10 px-4 py-2.5 text-sm font-semibold text-[#082A4E] hover:bg-[#1F8286]/20 transition-colors cursor-pointer"
                >
                  <ShieldCheck className="h-4 w-4 text-[#1F8286]" aria-hidden="true" />
                  <span>Espace Admin</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleAuthClick}
                className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-[#DCE5EC] bg-white px-4 py-2.5 text-sm font-medium text-[#082A4E] hover:bg-[#F4F7F9] transition-colors cursor-pointer"
              >
                {isSignedIn ? (
                  <>
                    <UserCheck className="h-4 w-4 text-[#1F8286]" aria-hidden="true" />
                    <span>{accountLabel}</span>
                  </>
                ) : (
                  <>
                    <LogIn className="h-4 w-4 text-[#1F8286]" aria-hidden="true" />
                    <span>Connexion / Créer un compte</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleQuoteClick}
                className="w-full rounded-md bg-[#082A4E] px-4 py-3 text-sm font-semibold text-white hover:bg-[#0F3B69] transition-colors cursor-pointer"
              >
                Demander un devis
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
