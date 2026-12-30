import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  ImageOff,
  Minus,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
  ZoomIn,
} from 'lucide-react';
import {
  CATEGORIES,
  PRICE_ITEMS,
  type CategoryId,
  type EstimateEntry,
  type PriceItem,
  formatMillimes,
  getCategoryById,
  normalizeText,
} from '../data/catalog';
import { PRECISION_EASE, Reveal } from './MotionPrimitives';
import { SectionBackdrop } from './SectionBackdrop';

interface LightboxPreviewItem {
  id: string;
  name: string;
  categoryTitle: string;
  imageUrl: string;
  priceMillimes?: number;
  item?: PriceItem;
}

interface PriceCatalogProps {
  selectedCategory: CategoryId | 'all';
  onCategoryChange: (cat: CategoryId | 'all') => void;
  estimate: EstimateEntry[];
  onAddItem: (item: PriceItem) => void;
  onUpdateQty: (itemId: string, delta: number) => void;
  onRemoveItem: (itemId: string) => void;
  onClearEstimate: () => void;
  onSendEstimateToForm: () => void;
}

export function PriceCatalog({
  selectedCategory,
  onCategoryChange,
  estimate,
  onAddItem,
  onUpdateQty,
  onRemoveItem,
  onClearEstimate,
}: PriceCatalogProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [previewItem, setPreviewItem] = useState<LightboxPreviewItem | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const markImageBroken = (id: string) => {
    setBrokenImages((prev) => (prev[id] ? prev : { ...prev, [id]: true }));
  };

  useEffect(() => {
    if (!previewItem) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setPreviewItem(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [previewItem]);

  const openPriceItemPreview = (item: PriceItem) => {
    if (!item.imageUrl || brokenImages[item.id]) return;
    const cat = getCategoryById(item.categoryId);
    setPreviewItem({
      id: item.id,
      name: item.name,
      categoryTitle: cat?.title ?? 'Prestation',
      imageUrl: item.imageUrl,
      priceMillimes: item.priceMillimes,
      item,
    });
  };

  const scrollToContact = () => {
    setPreviewItem(null);
    const section = document.getElementById('contact');
    section?.scrollIntoView({ behavior: 'smooth' });
  };

  const qtyById = useMemo(() => {
    const map = new Map<string, number>();
    for (const entry of estimate) {
      map.set(entry.item.id, entry.quantity);
    }
    return map;
  }, [estimate]);

  const filteredGroups = useMemo(() => {
    const q = normalizeText(searchQuery);

    return CATEGORIES.filter((cat) => selectedCategory === 'all' || cat.id === selectedCategory)
      .map((cat) => {
        const items = PRICE_ITEMS.filter((item) => {
          if (item.categoryId !== cat.id) return false;
          if (!q) return true;
          return (
            normalizeText(item.name).includes(q) ||
            normalizeText(cat.title).includes(q)
          );
        });
        return { category: cat, items };
      })
      .filter((group) => group.items.length > 0);
  }, [selectedCategory, searchQuery]);

  const totalCount = useMemo(
    () => estimate.reduce((sum, entry) => sum + entry.quantity, 0),
    [estimate]
  );

  const totalMillimes = useMemo(
    () => estimate.reduce((sum, entry) => sum + entry.item.priceMillimes * entry.quantity, 0),
    [estimate]
  );

  const matchingTotal = filteredGroups.reduce((acc, g) => acc + g.items.length, 0);

  return (
    <section id="tarifs" className="relative border-b border-[#082A4E]/[0.08] bg-transparent py-20 lg:py-24">
      <SectionBackdrop variant="tarifs" />
      <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Section header */}
        <Reveal className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-[0.1em] text-[#1F8286] uppercase">
              Grille tarifaire officielle
            </p>
            <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#082A4E] sm:text-4xl [text-wrap:balance]">
              Liste des prix & estimateur de devis
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#4a5d70] sm:text-[15px]">
              Tarifs exprimés en dinars tunisiens (DT). L’ensemble de nos travaux fixes et
              amovibles est réalisé via un flux numérique. Recherchez une prestation ou composez
              une estimation indicative à joindre à votre demande de travail.
            </p>
          </div>
        </Reveal>

        {/* Search + category filter controls */}
        <div className="no-print mt-10 flex flex-col gap-4 rounded-2xl border border-[#dce5ec] bg-white/95 p-4 backdrop-blur-sm ddl-shadow-studio sm:p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#66798c]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher : zircone, E-MAX, PEEK, gouttière..."
                aria-label="Rechercher une prestation dentaire"
                className="h-10 w-full rounded-md border border-[#dce5ec] bg-[#f4f7f9]/60 pl-9 pr-9 text-sm text-[#152536] placeholder:text-[#66798c] focus:border-[#082a4e] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3bb0b5]/30 transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Effacer la recherche"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[#66798c] hover:text-[#082a4e] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <p className="text-xs font-medium text-[#66798c] whitespace-nowrap shrink-0 tabular-nums">
              {matchingTotal} {matchingTotal > 1 ? 'prestations affichées' : 'prestation affichée'}
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filtrer par catégorie de prothèse"
            className="flex items-center gap-1.5 overflow-x-auto pb-1 pt-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedCategory === 'all'}
              onClick={() => onCategoryChange('all')}
              className={`relative rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3bb0b5] ${
                selectedCategory === 'all'
                  ? 'text-white'
                  : 'bg-[#f4f7f9] text-[#4a5d70] hover:bg-[#ebf1f5] hover:text-[#082a4e]'
              }`}
            >
              {selectedCategory === 'all' && (
                <motion.span
                  layoutId="activePriceCategoryTab"
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  className="absolute inset-0 rounded-md bg-[#082a4e]"
                  aria-hidden="true"
                />
              )}
              <span className="relative z-10">Toutes ({PRICE_ITEMS.length})</span>
            </button>
            {CATEGORIES.map((cat) => {
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onCategoryChange(cat.id)}
                  className={`relative rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3bb0b5] ${
                    active
                      ? 'text-white'
                      : 'bg-[#f4f7f9] text-[#4a5d70] hover:bg-[#ebf1f5] hover:text-[#082a4e]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="activePriceCategoryTab"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className="absolute inset-0 rounded-md bg-[#082a4e]"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10">{cat.shortTitle}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Main split: Price tables + Sticky Estimator */}
        <div className="mt-8 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* Price list tables */}
          <div className="space-y-6 lg:col-span-8">
            <AnimatePresence mode="popLayout">
            {filteredGroups.length === 0 ? (
              <motion.div
                key="empty-search"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25, ease: PRECISION_EASE }}
                className="rounded-xl border border-[#dce5ec] bg-white px-6 py-14 text-center"
              >
                <p className="text-base font-semibold text-[#082a4e]">
                  Aucune prestation ne correspond à « {searchQuery} »
                </p>
                <p className="mt-2 text-sm text-[#66798c]">
                  Essayez un autre terme comme « zircone », « bridge », « châssis » ou « rebasage ».
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    onCategoryChange('all');
                  }}
                  className="mt-5 inline-flex items-center gap-2 rounded-md bg-[#082a4e] px-4 py-2 text-sm font-medium text-white hover:bg-[#0f3b69] transition-colors cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>Réinitialiser les filtres</span>
                </button>
              </motion.div>
            ) : (
              filteredGroups.map(({ category, items }) => (
                <motion.div
                  layout
                  key={category.id}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.28, ease: PRECISION_EASE }}
                  className="overflow-hidden rounded-2xl border border-[#dce5ec] bg-white shadow-[0_10px_28px_-18px_rgba(8,42,78,0.2)] transition-shadow hover:shadow-[0_16px_38px_-18px_rgba(8,42,78,0.26)]"
                >
                  <div className="flex items-center justify-between gap-4 border-b border-[#3BB0B5]/35 bg-gradient-to-r from-[#082A4E] via-[#0B335C] to-[#0E3E6F] px-5 py-4 text-white">
                    <h3 className="font-display text-sm font-bold tracking-wide sm:text-[15px]">
                      {category.title}
                    </h3>
                    <span className="font-mono text-xs text-[#9EE6E9] tabular-nums whitespace-nowrap shrink-0">
                      {items.length} {items.length > 1 ? 'lignes' : 'ligne'}
                    </span>
                  </div>

                  <div className="divide-y divide-[#ebf1f5]">
                    {items.map((item) => {
                      const qty = qtyById.get(item.id) ?? 0;

                      return (
                        <div
                          key={item.id}
                          className={`flex items-center justify-between gap-3 px-4 py-3 sm:px-5 transition-colors ${
                            qty > 0 ? 'bg-[#3bb0b5]/[0.06]' : 'hover:bg-[#f4f7f9]/70'
                          }`}
                        >
                          <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-3.5">
                            {item.imageUrl && !brokenImages[item.id] ? (
                              <button
                                type="button"
                                onClick={() => openPriceItemPreview(item)}
                                aria-label={`Agrandir la photo de ${item.name}`}
                                className="group relative h-12 w-12 sm:h-14 sm:w-14 shrink-0 overflow-hidden rounded-xl border border-[#dce5ec] bg-[#f4f7f9] shadow-[0_2px_8px_-4px_rgba(8,42,78,0.18)] transition-all duration-200 hover:border-[#3bb0b5] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3bb0b5]"
                              >
                                <img
                                  src={item.imageUrl}
                                  alt={item.name}
                                  loading="lazy"
                                  onError={() => markImageBroken(item.id)}
                                  className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                                />
                                <span
                                  className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#051b31]/0 text-white opacity-0 transition-all duration-200 group-hover:bg-[#051b31]/35 group-hover:opacity-100"
                                  aria-hidden="true"
                                >
                                  <ZoomIn className="h-4 w-4" />
                                </span>
                              </button>
                            ) : (
                              <div
                                className="flex h-12 w-12 sm:h-14 sm:w-14 shrink-0 items-center justify-center rounded-lg border border-[#dce5ec] bg-[#f4f7f9] text-[#8ea0b2]"
                                aria-hidden="true"
                              >
                                <ImageOff className="h-4 w-4" />
                              </div>
                            )}

                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-medium text-[#152536]">{item.name}</p>
                            </div>
                          </div>

                          <div className="flex items-center gap-3 sm:gap-5 shrink-0">
                            <span className="font-mono text-sm font-semibold tabular-nums text-[#1f8286] whitespace-nowrap">
                              {formatMillimes(item.priceMillimes)}
                              <span className="ml-1 text-[11px] font-normal text-[#66798c]">
                                DT
                              </span>
                            </span>

                            <div className="no-print flex items-center">
                              {qty === 0 ? (
                                <motion.button
                                  type="button"
                                  whileTap={{ scale: 0.92 }}
                                  onClick={() => onAddItem(item)}
                                  aria-label={`Ajouter ${item.name} à l'estimation`}
                                  className="inline-flex h-8 items-center gap-1 rounded-md border border-[#dce5ec] bg-white px-2.5 text-xs font-medium text-[#082a4e] hover:border-[#082a4e] hover:bg-[#082a4e] hover:text-white transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3bb0b5]"
                                >
                                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span className="hidden sm:inline">Ajouter</span>
                                </motion.button>
                              ) : (
                                <div className="inline-flex h-8 items-center overflow-hidden rounded-md border border-[#082a4e] bg-white">
                                  <button
                                    type="button"
                                    onClick={() => onUpdateQty(item.id, -1)}
                                    aria-label={`Retirer une unité de ${item.name}`}
                                    className="flex h-full w-7 items-center justify-center text-[#082a4e] hover:bg-[#f4f7f9] cursor-pointer"
                                  >
                                    <Minus className="h-3.5 w-3.5" />
                                  </button>
                                  <span className="w-7 text-center font-mono text-xs font-semibold tabular-nums text-[#082a4e]">
                                    {qty}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => onUpdateQty(item.id, 1)}
                                    aria-label={`Ajouter une unité de ${item.name}`}
                                    className="flex h-full w-7 items-center justify-center text-[#082a4e] hover:bg-[#f4f7f9] cursor-pointer"
                                  >
                                    <Plus className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </motion.div>
              ))
            )}
            </AnimatePresence>
          </div>

          {/* Sticky Estimator Panel */}
          <aside className="lg:sticky lg:top-24 lg:col-span-4">
            <div className="relative overflow-hidden rounded-2xl border border-[#dce5ec] bg-white p-5 ddl-shadow-studio sm:p-6">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#082A4E] via-[#3BB0B5] to-[#E5C17B]"
              />
              <div className="flex items-start justify-between gap-3 border-b border-[#ebf1f5] pb-4 pt-1">
                <div>
                  <h3 className="font-display text-base font-bold text-[#082a4e]">Estimation de devis</h3>
                  <p className="mt-0.5 text-xs text-[#66798c] tabular-nums">
                    {totalCount === 0
                      ? 'Sélectionnez des prestations dans la liste'
                      : `${totalCount} ${totalCount > 1 ? 'éléments sélectionnés' : 'élément sélectionné'}`}
                  </p>
                </div>

                {estimate.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearEstimate}
                    aria-label="Vider l'estimation"
                    className="no-print text-xs font-medium text-[#66798c] hover:text-red-700 transition-colors cursor-pointer"
                  >
                    Vider
                  </button>
                )}
              </div>

              {estimate.length === 0 ? (
                <div className="py-8 text-center">
                  <p className="text-sm text-[#4a5d70]">
                    Aucune prestation ajoutée pour le moment.
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-[#66798c]">
                    Cliquez sur « + Ajouter » à côté d’un acte pour calculer instantanément le
                    montant estimatif de votre cas.
                  </p>
                </div>
              ) : (
                <>
                  <ul className="max-h-72 divide-y divide-[#ebf1f5] overflow-y-auto py-2 pr-1">
                    <AnimatePresence initial={false}>
                    {estimate.map(({ item, quantity }) => (
                      <motion.li
                        key={item.id}
                        layout
                        initial={{ opacity: 0, x: 12 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -12 }}
                        transition={{ duration: 0.22, ease: PRECISION_EASE }}
                        className="flex items-start justify-between gap-3 py-3"
                      >
                        {item.imageUrl && !brokenImages[item.id] && (
                          <button
                            type="button"
                            onClick={() => openPriceItemPreview(item)}
                            aria-label={`Voir la photo de ${item.name}`}
                            className="h-10 w-10 shrink-0 overflow-hidden rounded-md border border-[#dce5ec] bg-[#f4f7f9] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3bb0b5]"
                          >
                            <img
                              src={item.imageUrl}
                              alt={item.name}
                              loading="lazy"
                              onError={() => markImageBroken(item.id)}
                              className="h-full w-full object-cover"
                            />
                          </button>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-[#152536] leading-snug">
                            {item.name}
                          </p>
                          <p className="mt-1 font-mono text-xs tabular-nums text-[#66798c]">
                            {quantity} × {formatMillimes(item.priceMillimes)} DT
                          </p>
                        </div>

                        <div className="flex flex-col items-end gap-1.5 shrink-0">
                          <span className="font-mono text-sm font-semibold tabular-nums text-[#082a4e]">
                            {formatMillimes(item.priceMillimes * quantity)}
                          </span>
                          <div className="no-print flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.id, -1)}
                              aria-label={`Diminuer la quantité de ${item.name}`}
                              className="flex h-6 w-6 items-center justify-center rounded border border-[#dce5ec] text-[#4a5d70] hover:border-[#082a4e] hover:text-[#082a4e] cursor-pointer"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.id, 1)}
                              aria-label={`Augmenter la quantité de ${item.name}`}
                              className="flex h-6 w-6 items-center justify-center rounded border border-[#dce5ec] text-[#4a5d70] hover:border-[#082a4e] hover:text-[#082a4e] cursor-pointer"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onRemoveItem(item.id)}
                              aria-label={`Supprimer ${item.name}`}
                              className="ml-0.5 flex h-6 w-6 items-center justify-center rounded text-[#66798c] hover:bg-red-50 hover:text-red-700 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </motion.li>
                    ))}
                    </AnimatePresence>
                  </ul>

                  <div className="mt-2 border-t border-[#dce5ec] pt-4">
                    <div className="flex items-baseline justify-between gap-4">
                      <span className="text-sm font-medium text-[#4a5d70]">Total indicatif</span>
                      <motion.span
                        key={totalMillimes}
                        initial={{ scale: 1.08, color: '#1f8286' }}
                        animate={{ scale: 1, color: '#082a4e' }}
                        transition={{ duration: 0.25, ease: PRECISION_EASE }}
                        className="font-mono text-2xl font-bold tabular-nums text-[#082a4e]"
                      >
                        {formatMillimes(totalMillimes)}{' '}
                        <span className="text-sm font-medium text-[#1f8286]">DT</span>
                      </motion.span>
                    </div>
                    <p className="mt-2 text-[11px] leading-relaxed text-[#66798c]">
                      Montant indicatif établi d’après la grille officielle. À confirmer selon la
                      fiche de laboratoire et les spécificités cliniques.
                    </p>
                  </div>
                </>
              )}
            </div>
          </aside>
        </div>
      </div>

      {/* Lightbox Photo Preview Modal */}
      <AnimatePresence>
        {previewItem && (
          <motion.div
            key="catalog-lightbox"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setPreviewItem(null)}
            role="dialog"
            aria-modal="true"
            aria-label={previewItem.name}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#051b31]/75 p-4 backdrop-blur-xs"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.24, ease: PRECISION_EASE }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-xl overflow-hidden rounded-xl border border-[#dce5ec] bg-white shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                aria-label="Fermer l’aperçu"
                className="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-[#082a4e] shadow-sm hover:bg-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3bb0b5]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>

              <div className="flex max-h-[60vh] items-center justify-center overflow-hidden bg-[#f4f7f9] p-3">
                <img
                  src={previewItem.imageUrl}
                  alt={previewItem.name}
                  className="max-h-[56vh] w-auto rounded-md object-contain"
                />
              </div>

              <div className="flex flex-col gap-4 border-t border-[#dce5ec] p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#1f8286]">
                    {previewItem.categoryTitle}
                  </p>
                  <h4 className="mt-1 text-base font-bold text-[#082a4e] sm:text-lg">
                    {previewItem.name}
                  </h4>
                  {typeof previewItem.priceMillimes === 'number' ? (
                    <p className="mt-1 font-mono text-lg font-bold tabular-nums text-[#1f8286]">
                      {formatMillimes(previewItem.priceMillimes)}{' '}
                      <span className="text-xs font-normal text-[#66798c]">DT</span>
                    </p>
                  ) : (
                    <p className="mt-1 text-xs font-medium text-[#66798c]">
                      Tarif communiqué sur devis selon le cas clinique
                    </p>
                  )}
                </div>

                <div className="shrink-0">
                  {previewItem.item ? (() => {
                    const pricedItem = previewItem.item;
                    const qty = qtyById.get(pricedItem.id) ?? 0;
                    return qty === 0 ? (
                      <button
                        type="button"
                        onClick={() => onAddItem(pricedItem)}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#082a4e] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#0f3b69] transition-colors cursor-pointer sm:w-auto"
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        <span>Ajouter à l’estimation</span>
                      </button>
                    ) : (
                      <div className="inline-flex h-10 items-center overflow-hidden rounded-md border border-[#082a4e] bg-white">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(pricedItem.id, -1)}
                          aria-label={`Retirer une unité de ${pricedItem.name}`}
                          className="flex h-full w-9 items-center justify-center text-[#082a4e] hover:bg-[#f4f7f9] cursor-pointer"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-9 text-center font-mono text-sm font-semibold tabular-nums text-[#082a4e]">
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(pricedItem.id, 1)}
                          aria-label={`Ajouter une unité de ${pricedItem.name}`}
                          className="flex h-full w-9 items-center justify-center text-[#082a4e] hover:bg-[#f4f7f9] cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    );
                  })() : (
                    <button
                      type="button"
                      onClick={scrollToContact}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#082a4e] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#0f3b69] transition-colors cursor-pointer sm:w-auto"
                    >
                      <span>Demander un devis</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
