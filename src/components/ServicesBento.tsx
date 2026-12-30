import { type MouseEvent, useEffect, useMemo, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
} from 'framer-motion';
import { ArrowRight, CheckCircle2, Expand, Sparkles, X } from 'lucide-react';
import { type CategoryId } from '../data/catalog';
import { ATELIER_MEDIA } from '../data/media';
import { PRECISION_EASE, Reveal } from './MotionPrimitives';
import { SectionBackdrop } from './SectionBackdrop';

interface ServicesBentoProps {
  onSelectCategory: (categoryId: CategoryId) => void;
}

type ShowcaseFilter = 'all' | 'zircone' | 'implant' | 'amovible' | 'numerique';

interface ShowcaseItem {
  id: string;
  categoryId: CategoryId;
  filterGroup: Exclude<ShowcaseFilter, 'all'>;
  kicker: string;
  title: string;
  summary: string;
  priceLabel: string;
  imageUrl: string;
  imageAlt: string;
  spanClass: string;
  badge?: string;
  featured?: boolean;
  specs: string[];
}

const FILTER_TABS: Array<{ id: ShowcaseFilter; label: string }> = [
  { id: 'all', label: 'Toutes' },
  { id: 'zircone', label: 'Zircone & Esthétique' },
  { id: 'implant', label: 'Implantologie' },
  { id: 'amovible', label: 'Amovible & Flexite' },
  { id: 'numerique', label: 'Numérique 3D' },
];

const SHOWCASE_ITEMS: ShowcaseItem[] = [
  {
    id: 'zirconia-metal-intrados',
    categoryId: 'zircone-vitro',
    filterGroup: 'zircone',
    kicker: 'Hybride haute résistance',
    title: 'Bridge zircone renforcé métal (intrados)',
    summary:
      'Bridge scellé sur piliers dentaires en zircone esthétique multicouche, renforcé par une armature métallique usinée au niveau de l’intrados pour une résistance mécanique durable.',
    priceLabel: 'Sur devis',
    imageUrl: ATELIER_MEDIA.workZirconiaMetalIntrados,
    imageAlt:
      'Bridge trois éléments vu par l’intrados révélant le renfort interne métallique chrome-cobalt des deux piliers et l’intermédiaire central en zircone',
    spanClass: 'lg:col-span-7',
    badge: 'Nouvelle réalisation',
    featured: true,
    specs: [
      'Conçu pour piliers naturels / dents préparées (scellement classique)',
      'Renfort et collier métallique Cr-Co précis au niveau de l’intrados des couronnes piliers',
      'Intermédiaires pleins en zircone esthétique, haute résistance pour les ponts postérieurs',
    ],
  },
  {
    id: 'emax-veneers',
    categoryId: 'zircone-vitro',
    filterGroup: 'zircone',
    kicker: 'Esthétique antérieure',
    title: 'Facettes & vitro-céramique',
    summary:
      'Restaurations sans métal ultra-fines alliant translucidité naturelle et adaptation marginale précise.',
    priceLabel: 'Dès 150.000 DT',
    imageUrl: ATELIER_MEDIA.workEmaxVeneers,
    imageAlt: 'Six facettes ultra-fines en vitro-céramique sur ardoise sombre',
    spanClass: 'lg:col-span-5',
    specs: [
      'E-MAX CAD ou vitro-céramique stratifiée main',
      'Épaisseur ultra-fine préservant l’émail naturel',
      'Teinte personnalisée sur guide VITA',
    ],
  },
  {
    id: 'full-arch-zirconia',
    categoryId: 'ceramo-metallique',
    filterGroup: 'implant',
    kicker: 'Réhabilitation complète',
    title: 'Bridge complet sur implant',
    summary:
      'Barres All-on-4 et bridges complets en zircone multicouche avec caractérisation gingivale naturelle.',
    priceLabel: 'Barre dès 450.000 DT',
    imageUrl: ATELIER_MEDIA.workZirconiaArch,
    imageAlt: 'Bridge complet sur implant en zircone multicouche avec gencive caractérisée',
    spanClass: 'lg:col-span-6',
    specs: [
      'Conception All-on-4 / All-on-6 sur mesure',
      'Équilibre occlusal contrôlé sur articulateur',
      'Fausse gencive céramique ou composite stratifiée',
    ],
  },
  {
    id: 'implant-abutment',
    categoryId: 'zircone-vitro',
    filterGroup: 'implant',
    kicker: 'Implantologie CAD/CAM',
    title: 'Piliers & couronnes transvissées',
    summary:
      'Conception numérique sur embase titane garantissant une passivité et une intégration gingivale optimales.',
    priceLabel: 'Dès 100.000 DT',
    imageUrl: ATELIER_MEDIA.workImplantAbutment,
    imageAlt: 'Pilier implantaire en titane usiné et couronne transvissée en zircone',
    spanClass: 'lg:col-span-6',
    specs: [
      'Profil d’émergence anatomique biocompatible',
      'Collage calibré sur embase titane certifiée',
      'Compatible principaux systèmes implantaires',
    ],
  },
  {
    id: 'crown-bridge',
    categoryId: 'zircone-vitro',
    filterGroup: 'zircone',
    kicker: 'Prothèse conjointe',
    title: 'Couronnes & bridges zircone',
    summary:
      'Zircone monolithique ou stratifiée, stratification céramique main et morphologie occlusale équilibrée.',
    priceLabel: 'Dès 120.000 DT',
    imageUrl: ATELIER_MEDIA.workCrownBridge,
    imageAlt: 'Bridge zircone trois éléments et couronne antérieure céramique',
    spanClass: 'lg:col-span-5',
    specs: [
      'Full zircone haute translucidité ou chape stratifiée',
      'Points de contact interproximaux précis',
      'Polissage miroir respectueux des dents antagonistes',
    ],
  },
  {
    id: 'peek-metal-chassis',
    categoryId: 'amovibles',
    filterGroup: 'amovible',
    kicker: 'Prothèse adjointe',
    title: 'Châssis PEEK & chrome-cobalt',
    summary:
      'Plaques métalliques stellite polies miroir ou armatures PEEK ultra-légères et biocompatibles sans métal.',
    priceLabel: 'Dès 300.000 DT',
    imageUrl: ATELIER_MEDIA.workHybridPeekChassis,
    imageAlt: 'Armature PEEK blanche usinée à côté d’un châssis métallique chrome-cobalt poli miroir',
    spanClass: 'lg:col-span-7',
    badge: 'Métal & PEEK',
    specs: [
      'Châssis chrome-cobalt rigide et finement équilibré',
      'Option PEEK hypoallergénique ultra-léger (dès 650.000 DT)',
      'Crochets rétentifs et attachements de précision',
    ],
  },
  {
    id: 'surgical-guide-3d',
    categoryId: 'impression',
    filterGroup: 'numerique',
    kicker: 'Chirurgie guidée 3D',
    title: 'Guide chirurgical imprimé',
    summary:
      'Guides implantaires transparents imprimés en haute définition avec douilles acier calibrées pour un forage sécurisé.',
    priceLabel: 'Sur devis',
    imageUrl: ATELIER_MEDIA.workSurgicalGuide3d,
    imageAlt:
      'Guide chirurgical implantaire transparent imprimé en 3D avec douille acier calibrée et fenêtres de contrôle sur modèle imprimé',
    spanClass: 'lg:col-span-6',
    specs: [
      'Résine médicale transparente stérilisable',
      'Douilles métalliques positionnées selon planification CBCT',
      'Modèle arcade imprimé haute résolution inclus',
    ],
  },
  {
    id: 'flexite-denture',
    categoryId: 'flexites',
    filterGroup: 'amovible',
    kicker: 'Confort & discrétion',
    title: 'Prothèse flexible Flexite',
    summary:
      'Prothèse partielle sans crochet métallique, ultra-fine, souple et naturellement translucide pour un confort immédiat.',
    priceLabel: 'Dès 150.000 DT',
    imageUrl: ATELIER_MEDIA.workFlexiteDenture,
    imageAlt: 'Prothèse partielle flexible Flexite translucide rose avec dents naturelles sur ardoise',
    spanClass: 'lg:col-span-6',
    specs: [
      'Absence totale de crochets métalliques visibles',
      'Matériau thermoplastique résistant et léger',
      'De 1 à 13+ dents ou prothèse complète',
    ],
  },
];

interface ShowcaseCardProps {
  item: ShowcaseItem;
  index: number;
  failed: boolean;
  onImageError: (id: string) => void;
  onSelectCategory: (categoryId: CategoryId) => void;
  onInspect: (item: ShowcaseItem) => void;
}

function ShowcaseCard({
  item,
  index,
  failed,
  onImageError,
  onSelectCategory,
  onInspect,
}: ShowcaseCardProps) {
  const prefersReduced = useReducedMotion();
  const pointerX = useMotionValue(50);
  const pointerY = useMotionValue(50);
  const spotlight = useMotionTemplate`radial-gradient(420px circle at ${pointerX}% ${pointerY}%, rgba(92, 208, 213, 0.24), transparent 62%)`;

  const handleMouseMove = (e: MouseEvent<HTMLButtonElement>) => {
    if (prefersReduced) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    pointerX.set(((e.clientX - rect.left) / rect.width) * 100);
    pointerY.set(((e.clientY - rect.top) / rect.height) * 100);
  };

  return (
    <motion.div
      layout
      initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 26, scale: 0.97 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: 12 }}
      viewport={{ once: true, amount: 'some' }}
      transition={{
        layout: { duration: 0.42, ease: PRECISION_EASE },
        duration: prefersReduced ? 0 : 0.55,
        delay: prefersReduced ? 0 : Math.min(index * 0.06, 0.36),
        ease: PRECISION_EASE,
      }}
      className={`relative ${item.spanClass}`}
    >
      <motion.button
        type="button"
        onClick={() => onSelectCategory(item.categoryId)}
        onMouseMove={handleMouseMove}
        whileHover={prefersReduced ? undefined : { y: -6 }}
        whileTap={prefersReduced ? undefined : { scale: 0.99 }}
        transition={{ duration: 0.28, ease: PRECISION_EASE }}
        className="group relative flex h-[320px] w-full flex-col justify-end overflow-hidden rounded-2xl border border-[#DCE5EC] bg-[#061D36] text-left shadow-[0_14px_34px_-18px_rgba(8,42,78,0.32)] transition-shadow duration-300 hover:border-[#3BB0B5]/65 hover:shadow-[0_24px_48px_-18px_rgba(8,42,78,0.48)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3BB0B5] focus-visible:ring-offset-2 sm:h-[360px]"
      >
        {!failed ? (
          <img
            src={item.imageUrl}
            alt={item.imageAlt}
            referrerPolicy="no-referrer"
            onError={() => onImageError(item.id)}
            className={`absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.08] ${
              item.featured && !prefersReduced ? 'ddl-ken-burns' : ''
            }`}
          />
        ) : (
          <div
            className="absolute inset-0 bg-gradient-to-br from-[#051B31] via-[#082A4E] to-[#1F8286]/60"
            aria-hidden="true"
          />
        )}

        {/* Interactive pointer-tracking cyan studio spotlight */}
        {!prefersReduced && (
          <motion.div
            aria-hidden="true"
            style={{ background: spotlight }}
            className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          />
        )}

        {/* Diagonal glass specular sheen sweep on hover */}
        {!prefersReduced && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/18 to-transparent skew-x-[-18deg] transition-transform duration-1000 ease-out group-hover:translate-x-[180%]"
          />
        )}

        {/* Measured bottom contrast scrim */}
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#041426]/95 via-[#041426]/48 to-transparent transition-opacity duration-300 group-hover:from-[#041426] group-hover:via-[#041426]/58"
          aria-hidden="true"
        />

        {/* Animated top edge accent */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px] origin-left scale-x-0 bg-gradient-to-r from-[#3BB0B5] via-[#5CD0D5] to-[#E5C17B] transition-transform duration-500 ease-out group-hover:scale-x-100"
        />

        {/* Optional corner label */}
        {item.badge && (
          <div className="pointer-events-none absolute left-5 top-5 z-10 inline-flex items-center gap-1.5 rounded-md border border-[#5CD0D5]/40 bg-[#051B31]/75 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#5CD0D5] backdrop-blur-md">
            <Sparkles className="h-3 w-3 text-[#E5C17B]" aria-hidden="true" />
            <span>{item.badge}</span>
          </div>
        )}

        <div className="relative z-10 p-6 sm:p-7">
          <div className="flex items-center gap-2 text-xs font-medium">
            <span className="text-[#E5C17B]">{item.kicker}</span>
            <span className="text-white/40" aria-hidden="true">
              ·
            </span>
            <span className="font-mono tabular-nums text-[#5CD0D5]">
              {item.priceLabel}
            </span>
          </div>

          <div className="mt-2 flex items-end justify-between gap-4">
            <div className="min-w-0">
              <h3 className="font-display text-xl font-bold tracking-tight text-white transition-transform duration-300 ease-out group-hover:translate-x-0.5 sm:text-2xl">
                {item.title}
              </h3>
              <p className="mt-1.5 max-w-lg text-sm leading-relaxed text-[#D7E4F0] line-clamp-2 transition-colors duration-300 group-hover:text-white">
                {item.summary}
              </p>
              <div className="mt-3 h-0.5 w-10 origin-left bg-[#3BB0B5] transition-all duration-300 ease-out group-hover:w-20 group-hover:bg-[#E5C17B]" />
            </div>

            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white backdrop-blur-sm transition-all duration-300 group-hover:scale-105 group-hover:border-[#3BB0B5] group-hover:bg-[#3BB0B5] group-hover:text-[#041426]">
              <ArrowRight
                className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </span>
          </div>
        </div>
      </motion.button>

      {/* Quick-view macro zoom trigger */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onInspect(item);
        }}
        aria-label={`Agrandir et voir les détails : ${item.title}`}
        className="absolute right-4 top-4 z-20 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-[#051B31]/65 text-white/90 backdrop-blur-md transition-all duration-200 hover:scale-105 hover:border-[#5CD0D5] hover:bg-[#3BB0B5] hover:text-[#041426] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3BB0B5]"
      >
        <Expand className="h-4 w-4" aria-hidden="true" />
      </button>
    </motion.div>
  );
}

export function ServicesBento({ onSelectCategory }: ServicesBentoProps) {
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});
  const [activeFilter, setActiveFilter] = useState<ShowcaseFilter>('all');
  const [inspectedItem, setInspectedItem] = useState<ShowcaseItem | null>(null);
  const prefersReduced = useReducedMotion();

  const visibleItems = useMemo(() => {
    if (activeFilter === 'all') return SHOWCASE_ITEMS;
    return SHOWCASE_ITEMS.filter((item) => item.filterGroup === activeFilter);
  }, [activeFilter]);

  useEffect(() => {
    if (!inspectedItem) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setInspectedItem(null);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [inspectedItem]);

  return (
    <section
      id="prestations"
      className="relative overflow-hidden border-b border-[#082A4E]/[0.08] bg-transparent py-20 lg:py-24"
    >
      <SectionBackdrop variant="prestations" />

      <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <Reveal className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-[0.12em] text-[#1F8286] uppercase">
              Nos réalisations & savoir-faire
            </p>
            <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#082A4E] sm:text-4xl [text-wrap:balance]">
              Haute précision esthétique et mécanique
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-[#4A5D70]">
            Explorez nos travaux phares — du bridge zircone renforcé métal à l’intrados jusqu’aux
            guides chirurgicaux 3D — et cliquez pour accéder aux tarifs officiels.
          </p>
        </Reveal>

        {/* Animated discipline filter bar */}
        <Reveal delay={0.08} className="mt-8">
          <div
            role="tablist"
            aria-label="Filtrer les réalisations"
            className="inline-flex flex-wrap items-center gap-1.5 rounded-xl border border-[#DCE5EC] bg-white/92 p-1.5 backdrop-blur-md ddl-shadow-studio"
          >
            {FILTER_TABS.map((tab) => {
              const isActive = activeFilter === tab.id;
              const count =
                tab.id === 'all'
                  ? SHOWCASE_ITEMS.length
                  : SHOWCASE_ITEMS.filter((item) => item.filterGroup === tab.id).length;

              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveFilter(tab.id)}
                  className={`relative rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3BB0B5] ${
                    isActive ? 'text-white' : 'text-[#4A5D70] hover:text-[#082A4E]'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="showcase-filter-indicator"
                      transition={{
                        type: 'spring',
                        stiffness: 380,
                        damping: 32,
                      }}
                      className="absolute inset-0 rounded-lg bg-[#082A4E] shadow-sm"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10 inline-flex items-center gap-1.5">
                    <span>{tab.label}</span>
                    <span
                      className={`font-mono text-[10px] ${
                        isActive ? 'text-[#5CD0D5]' : 'text-[#8EA0B2]'
                      }`}
                    >
                      {count}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </Reveal>

        {/* Photographic asymmetric animated bento showcase */}
        <motion.div
          layout
          className="mt-8 grid grid-cols-1 gap-5 lg:grid-cols-12"
        >
          <AnimatePresence mode="popLayout">
            {visibleItems.map((item, idx) => (
              <ShowcaseCard
                key={item.id}
                item={
                  activeFilter === 'all'
                    ? item
                    : { ...item, spanClass: visibleItems.length === 1 ? 'lg:col-span-12' : 'lg:col-span-6' }
                }
                index={idx}
                failed={Boolean(imgErrors[item.id])}
                onImageError={(id) => setImgErrors((prev) => ({ ...prev, [id]: true }))}
                onSelectCategory={onSelectCategory}
                onInspect={setInspectedItem}
              />
            ))}
          </AnimatePresence>
        </motion.div>
      </div>

      {/* Macro Lightbox Detail Modal */}
      <AnimatePresence>
        {inspectedItem && (
          <motion.div
            key="showcase-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            role="dialog"
            aria-modal="true"
            aria-label={inspectedItem.title}
            onClick={(e) => {
              if (e.target === e.currentTarget) setInspectedItem(null);
            }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#041426]/80 p-4 backdrop-blur-sm"
          >
            <motion.div
              key="showcase-modal-panel"
              initial={prefersReduced ? { opacity: 1 } : { opacity: 0, scale: 0.94, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.28, ease: PRECISION_EASE }}
              className="relative w-full max-w-3xl overflow-hidden rounded-2xl border border-white/15 bg-[#061D36] text-white shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setInspectedItem(null)}
                aria-label="Fermer l’aperçu"
                className="absolute right-4 top-4 z-20 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-[#041426]/70 text-white hover:bg-[#3BB0B5] hover:text-[#041426] transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>

              <div className="relative h-64 sm:h-80 w-full overflow-hidden bg-[#041426]">
                <img
                  src={inspectedItem.imageUrl}
                  alt={inspectedItem.imageAlt}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#061D36] via-transparent to-transparent"
                />
                {inspectedItem.badge && (
                  <div className="absolute left-5 top-5 inline-flex items-center gap-1.5 rounded-md border border-[#5CD0D5]/40 bg-[#041426]/80 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#5CD0D5] backdrop-blur-md">
                    <Sparkles className="h-3 w-3 text-[#E5C17B]" aria-hidden="true" />
                    <span>{inspectedItem.badge}</span>
                  </div>
                )}
              </div>

              <div className="p-6 sm:p-7">
                <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
                  <span className="text-[#E5C17B]">{inspectedItem.kicker}</span>
                  <span className="text-white/30" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-mono tabular-nums text-[#5CD0D5]">
                    {inspectedItem.priceLabel}
                  </span>
                </div>

                <h3 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-white">
                  {inspectedItem.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#C7D7E6]">
                  {inspectedItem.summary}
                </p>

                <ul className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {inspectedItem.specs.map((spec) => (
                    <li
                      key={spec}
                      className="flex items-start gap-2 text-xs leading-relaxed text-[#E2ECF5]"
                    >
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#5CD0D5]"
                        aria-hidden="true"
                      />
                      <span>{spec}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-white/10 pt-5">
                  <button
                    type="button"
                    onClick={() => setInspectedItem(null)}
                    className="rounded-md border border-white/20 px-4 py-2 text-xs font-semibold text-white/90 hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    Fermer
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const cat = inspectedItem.categoryId;
                      setInspectedItem(null);
                      onSelectCategory(cat);
                    }}
                    className="inline-flex items-center gap-2 rounded-md bg-[#3BB0B5] px-4 py-2 text-xs font-bold text-[#041426] hover:bg-[#5CD0D5] transition-colors cursor-pointer"
                  >
                    <span>Voir la grille tarifaire</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
