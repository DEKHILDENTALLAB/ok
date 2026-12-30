import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import {
  ArrowDownRight,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Download,
  Sparkles,
} from 'lucide-react';
import { CATEGORIES, LAB_INFO, LAB_VALUES, PRICE_ITEMS } from '../data/catalog';
import { ATELIER_MEDIA } from '../data/media';
import {
  AnimatedCounter,
  PRECISION_EASE,
  StaggerGroup,
  StaggerItem,
} from './MotionPrimitives';

interface HeroProps {
  onRequestDiscoveryOffer: () => void;
}

interface HeroSlide {
  id: string;
  src: string;
  alt: string;
  label: string;
  kicker: string;
  objectPosition: string;
}

const SLIDE_INTERVAL_MS = 5500;

const HERO_SLIDES: HeroSlide[] = [
  {
    id: 'atelier-zircone',
    src: ATELIER_MEDIA.heroDentalAtelier,
    alt: 'Bridge et couronnes en zircone réalisés au laboratoire Dekhil Dental Lab',
    label: 'Zircone multicouche',
    kicker: 'Prothèse fixe',
    objectPosition: 'object-[72%_center] sm:object-[66%_center] lg:object-[76%_center]',
  },
  {
    id: 'bridge-complet',
    src: ATELIER_MEDIA.workZirconiaArch,
    alt: 'Bridge complet sur implant en zircone multicouche avec gencive caractérisée',
    label: 'Bridge complet sur implant',
    kicker: 'Réhabilitation globale',
    objectPosition: 'object-center',
  },
  {
    id: 'facettes-emax',
    src: ATELIER_MEDIA.workEmaxVeneers,
    alt: 'Facettes esthétiques en vitro-céramique E-MAX sur ardoise sombre',
    label: 'Facettes vitro-céramique',
    kicker: 'Esthétique antérieure',
    objectPosition: 'object-center',
  },
  {
    id: 'pilier-implant',
    src: ATELIER_MEDIA.workImplantAbutment,
    alt: 'Pilier implantaire en titane usiné et couronne transvissée en zircone',
    label: 'Pilier & couronne transvissée',
    kicker: 'Implantologie CAD/CAM',
    objectPosition: 'object-[42%_center] sm:object-[32%_center] lg:object-[25%_center]',
  },
  {
    id: 'bridge-3-elements',
    src: ATELIER_MEDIA.workCrownBridge,
    alt: 'Bridge zircone trois éléments et couronne antérieure céramique',
    label: 'Bridge & couronne céramique',
    kicker: 'Stratification main',
    objectPosition: 'object-center',
  },
];

export function Hero({ onRequestDiscoveryOffer }: HeroProps) {
  const [activeSlide, setActiveSlide] = useState(0);
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});
  const heroRef = useRef<HTMLElement>(null);
  const prefersReducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const bgY = useTransform(scrollYProgress, [0, 1], ['0%', '14%']);
  const bgScale = useTransform(scrollYProgress, [0, 1], [1, 1.07]);
  const contentOpacity = useTransform(scrollYProgress, [0, 0.85], [1, 0.35]);

  useEffect(() => {
    if (prefersReducedMotion) return;
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, SLIDE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [activeSlide, prefersReducedMotion]);

  const currentSlide = HERO_SLIDES[activeSlide];
  const slideNumber = String(activeSlide + 1).padStart(2, '0');
  const totalSlides = String(HERO_SLIDES.length).padStart(2, '0');

  const goPrev = () => {
    setActiveSlide((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  };

  const goNext = () => {
    setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
  };

  return (
    <>
      <section
        id="accueil"
        ref={heroRef}
        className="relative flex min-h-[620px] flex-col justify-between overflow-hidden bg-[#041426] text-white lg:min-h-[700px]"
      >
        {/* Top champagne-gold Discovery Offer ribbon — sits cleanly above the photo */}
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: PRECISION_EASE }}
          className="relative z-20 overflow-hidden border-b border-[#E5C17B]/45 bg-gradient-to-r from-[#061D36] via-[#0B2D52] to-[#061D36]"
        >
          <div
            className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-[#E5C17B]/18 to-transparent ddl-shimmer"
            aria-hidden="true"
          />

          <div className="relative mx-auto flex max-w-6xl flex-col items-start justify-between gap-2.5 px-4 py-2.5 sm:flex-row sm:items-center sm:gap-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="inline-flex items-center gap-1.5 rounded bg-gradient-to-r from-[#F2D596] to-[#D9AF60] px-2.5 py-0.5 font-mono text-sm font-extrabold tabular-nums text-[#041426] shadow-xs">
                <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <AnimatedCounter to={50} prefix="−" suffix=" %" durationMs={900} />
              </span>
              <p className="text-xs font-semibold tracking-wide text-white sm:text-[13px]">
                Offre de découverte{' '}
                <span className="font-normal text-[#C8D8E6]">
                  — sur votre première commande · nouveaux cabinets, sans engagement
                </span>
              </p>
            </div>

            <motion.button
              type="button"
              whileHover={{ x: 2 }}
              whileTap={{ scale: 0.97 }}
              transition={{ duration: 0.16, ease: PRECISION_EASE }}
              onClick={onRequestDiscoveryOffer}
              className="group inline-flex shrink-0 items-center gap-1.5 rounded border border-[#E5C17B]/60 bg-[#E5C17B]/12 px-3 py-1 text-xs font-semibold text-[#F4DC9F] hover:border-[#F4DC9F] hover:bg-[#E5C17B] hover:text-[#041426] transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C17B]"
            >
              <span>Profiter de l’offre</span>
              <ArrowRight
                className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </motion.button>
          </div>
        </motion.div>

        {/* Full-bleed hero stage with rotating prosthetic realizations backdrop */}
        <div className="relative flex flex-1 flex-col justify-between">
          {/* Parallax rotating studio photography backdrop */}
          <motion.div
            style={{ y: bgY, scale: bgScale }}
            className="pointer-events-none absolute inset-0 overflow-hidden will-change-transform"
            aria-hidden="true"
          >
            <AnimatePresence mode="sync">
              {!imgErrors[currentSlide.id] ? (
                <motion.img
                  key={currentSlide.id}
                  src={currentSlide.src}
                  alt={currentSlide.alt}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setImgErrors((prev) => ({ ...prev, [currentSlide.id]: true }))
                  }
                  initial={
                    prefersReducedMotion
                      ? { opacity: 1 }
                      : { opacity: 0, scale: 1.07 }
                  }
                  animate={{ opacity: 1, scale: 1 }}
                  exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0 }}
                  transition={{ duration: 1.15, ease: PRECISION_EASE }}
                  className={`absolute inset-0 h-full w-full object-cover ${currentSlide.objectPosition}`}
                />
              ) : (
                <div
                  key="fallback-gradient"
                  className="absolute inset-0 h-full w-full bg-gradient-to-br from-[#041426] via-[#082A4E] to-[#0D4B4E]"
                />
              )}
            </AnimatePresence>

            {/* Directional scrim keeping text crisp on the left and photos vivid on the right */}
            <div className="absolute inset-0 bg-gradient-to-r from-[#041426]/95 via-[#051B31]/74 via-[46%] to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#041426]/90 via-transparent via-[34%] to-[#041426]/28" />
            {/* Subtle teal ambient glow on the far left negative space */}
            <div className="absolute -left-24 top-1/4 h-72 w-72 rounded-full bg-[#3BB0B5]/18 blur-3xl" />
          </motion.div>

          {/* Main editorial content anchored left + sleek slide caption rail at bottom-right */}
          <motion.div
            style={{ opacity: contentOpacity }}
            className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col justify-between gap-10 px-4 pb-6 pt-14 sm:px-6 lg:px-8 lg:pb-8 lg:pt-16"
          >
            <div className="my-auto max-w-xl space-y-6 lg:max-w-[54%]">
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.48, ease: PRECISION_EASE }}
                className="flex items-center gap-3"
              >
                <span className="h-px w-8 bg-[#E5C17B]" aria-hidden="true" />
                <p className="text-[11px] font-semibold tracking-[0.14em] text-[#E5C17B] uppercase sm:text-xs">
                  {LAB_INFO.subtitle} · {LAB_INFO.city} · {LAB_INFO.foundedYear}
                </p>
              </motion.div>

              <motion.h1
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.62, delay: 0.08, ease: PRECISION_EASE }}
                className="font-display font-extrabold leading-[1.03] tracking-tight text-white [text-wrap:balance]"
                style={{ fontSize: 'clamp(2.35rem, 4.8vw, 4.1rem)' }}
              >
                Précision, rapidité et{' '}
                <span className="bg-gradient-to-r from-[#5CD0D5] via-[#9EE6E9] to-[#E5C17B] bg-clip-text text-transparent">
                  flux numérique
                </span>{' '}
                pour votre cabinet.
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.56, delay: 0.16, ease: PRECISION_EASE }}
                className="max-w-lg text-base leading-relaxed text-[#D7E4F0] sm:text-[17px]"
              >
                De la réception de vos fichiers STL à la livraison rapide : zircone multicouche,
                facettes vitro-céramique, implantologie et prothèses imprimées conçues en flux
                numérique intégral.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.24, ease: PRECISION_EASE }}
                className="flex flex-wrap items-center gap-3 pt-2"
              >
                <motion.a
                  href="#tarifs"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.97 }}
                  transition={{ duration: 0.18, ease: PRECISION_EASE }}
                  className="group inline-flex items-center gap-2 rounded-md bg-[#3BB0B5] px-6 py-3 text-sm font-semibold text-[#041426] shadow-[0_10px_28px_-12px_rgba(59,176,181,0.75)] hover:bg-[#5CD0D5] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5CD0D5] focus-visible:ring-offset-2 focus-visible:ring-offset-[#041426]"
                >
                  <span>Consulter les tarifs</span>
                  <ArrowDownRight
                    className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:translate-y-0.5"
                    aria-hidden="true"
                  />
                </motion.a>

                <motion.button
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.97 }}
                  transition={{ duration: 0.18, ease: PRECISION_EASE }}
                  onClick={onRequestDiscoveryOffer}
                  className="group inline-flex items-center gap-2 rounded-md bg-gradient-to-r from-[#E5C17B] to-[#D4A95A] px-5 py-3 text-sm font-bold text-[#041426] shadow-[0_10px_28px_-12px_rgba(229,193,123,0.7)] hover:from-[#F2D596] hover:to-[#E5C17B] transition-all cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C17B] focus-visible:ring-offset-2 focus-visible:ring-offset-[#041426]"
                >
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  <span>1re commande −50 %</span>
                </motion.button>

                <motion.a
                  href={LAB_INFO.priceListPdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.97 }}
                  transition={{ duration: 0.18, ease: PRECISION_EASE }}
                  className="inline-flex items-center gap-2 rounded-md border border-white/25 bg-[#041426]/35 px-4 py-3 text-sm font-medium text-white backdrop-blur-sm hover:border-white/50 hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5CD0D5]"
                >
                  <Download className="h-4 w-4 text-[#5CD0D5]" aria-hidden="true" />
                  <span>Tarifs PDF</span>
                </motion.a>
              </motion.div>
            </div>

            {/* Discreet modern slideshow control rail — anchored cleanly along the bottom edge */}
            <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
              <div
                className="flex items-center gap-2"
                role="tablist"
                aria-label="Galerie de réalisations prothétiques"
              >
                {HERO_SLIDES.map((slide, idx) => {
                  const isActive = idx === activeSlide;
                  return (
                    <button
                      key={slide.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-label={`Afficher ${slide.label}`}
                      onClick={() => setActiveSlide(idx)}
                      className="group relative flex h-6 items-center py-2 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#5CD0D5]"
                    >
                      <span
                        className={`relative block h-[2px] overflow-hidden rounded-full transition-all duration-300 ${
                          isActive
                            ? 'w-10 bg-white/25 sm:w-12'
                            : 'w-4 bg-white/30 group-hover:bg-white/60 sm:w-5'
                        }`}
                      >
                        {isActive && (
                          <motion.span
                            key={`progress-${slide.id}-${activeSlide}`}
                            initial={{ scaleX: prefersReducedMotion ? 1 : 0 }}
                            animate={{ scaleX: 1 }}
                            transition={
                              prefersReducedMotion
                                ? { duration: 0 }
                                : { duration: SLIDE_INTERVAL_MS / 1000, ease: 'linear' }
                            }
                            style={{ transformOrigin: 'left center' }}
                            className="absolute inset-0 bg-gradient-to-r from-[#5CD0D5] to-[#E5C17B]"
                          />
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-3">
                <div className="hidden text-right sm:block">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={currentSlide.id}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.28, ease: PRECISION_EASE }}
                    >
                      <p className="text-[10px] font-semibold tracking-[0.1em] text-[#E5C17B] uppercase">
                        {currentSlide.kicker}
                      </p>
                      <p className="text-xs font-medium text-white/90">{currentSlide.label}</p>
                    </motion.div>
                  </AnimatePresence>
                </div>

                <span className="font-mono text-[11px] font-semibold tabular-nums text-white/75">
                  {slideNumber}
                  <span className="mx-1 text-white/35">/</span>
                  {totalSlides}
                </span>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={goPrev}
                    aria-label="Photo précédente"
                    className="flex h-7 w-7 items-center justify-center rounded-full border border-white/20 bg-[#041426]/45 text-white/80 backdrop-blur-sm hover:border-white/50 hover:text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5CD0D5]"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={goNext}
                    aria-label="Photo suivante"
                    className="flex h-7 w-7 items-center justify-center rounded-full border border-white/20 bg-[#041426]/45 text-white/80 backdrop-blur-sm hover:border-white/50 hover:text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5CD0D5]"
                  >
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Bottom anchored key figures bar on the dark hero */}
          <div className="relative z-10 border-t border-white/12 bg-[#041426]/65 backdrop-blur-md">
            <div className="mx-auto grid max-w-6xl grid-cols-2 divide-y divide-white/10 px-4 sm:grid-cols-4 sm:divide-x sm:divide-y-0 sm:px-6 lg:px-8">
              <div className="py-4 pr-4 transition-colors hover:bg-white/[0.03] sm:py-5 sm:px-5 first:sm:pl-0">
                <p className="font-mono text-2xl font-bold tabular-nums text-white">
                  <AnimatedCounter to={PRICE_ITEMS.length} durationMs={900} />
                </p>
                <p className="mt-0.5 text-xs text-[#9EB5C7]">Prestations tarifées</p>
              </div>
              <div className="py-4 pl-4 transition-colors hover:bg-white/[0.03] sm:py-5 sm:px-5">
                <p className="font-mono text-2xl font-bold tabular-nums text-white">
                  <AnimatedCounter to={CATEGORIES.length} durationMs={700} />
                </p>
                <p className="mt-0.5 text-xs text-[#9EB5C7]">Pôles techniques</p>
              </div>
              <div className="py-4 pr-4 transition-colors hover:bg-white/[0.03] sm:py-5 sm:px-5">
                <p className="font-mono text-2xl font-bold tabular-nums text-[#E5C17B]">
                  <AnimatedCounter to={LAB_INFO.foundedYear} from={1970} durationMs={1150} />
                </p>
                <p className="mt-0.5 text-xs text-[#9EB5C7]">Fondé à Hammam-Sousse</p>
              </div>
              <div className="py-4 pl-4 transition-colors hover:bg-white/[0.03] sm:py-5 sm:px-5 last:sm:pr-0">
                <a href={LAB_INFO.phones[0].href} className="group block">
                  <p className="font-mono text-xl font-bold tabular-nums text-[#5CD0D5] group-hover:text-white transition-colors sm:text-2xl">
                    {LAB_INFO.phones[0].display}
                  </p>
                  <p className="mt-0.5 text-xs text-[#9EB5C7]">Contact direct laboratoire</p>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Clean light 4-column values strip */}
      <section className="border-b border-[#DCE5EC] bg-white py-10">
        <StaggerGroup
          staggerDelay={0.07}
          className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8"
        >
          {LAB_VALUES.map((value) => (
            <StaggerItem key={value.title} className="group">
              <p className="font-mono text-xs font-semibold tabular-nums text-[#1F8286]">
                {value.index}
              </p>
              <h2 className="mt-1.5 text-base font-bold text-[#082A4E]">{value.title}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[#4A5D70]">{value.description}</p>
            </StaggerItem>
          ))}
        </StaggerGroup>
      </section>
    </>
  );
}
