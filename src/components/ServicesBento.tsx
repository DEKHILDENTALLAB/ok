import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { type CategoryId } from '../data/catalog';
import { ATELIER_MEDIA } from '../data/media';
import {
  PRECISION_EASE,
  Reveal,
  StaggerGroup,
  StaggerItem,
} from './MotionPrimitives';

interface ServicesBentoProps {
  onSelectCategory: (categoryId: CategoryId) => void;
}

interface ShowcaseItem {
  id: string;
  categoryId: CategoryId;
  kicker: string;
  title: string;
  summary: string;
  priceLabel: string;
  imageUrl: string;
  imageAlt: string;
  spanClass: string;
}

const SHOWCASE_ITEMS: ShowcaseItem[] = [
  {
    id: 'full-arch-zirconia',
    categoryId: 'ceramo-metallique',
    kicker: 'Réhabilitation complète',
    title: 'Bridge complet sur implant',
    summary:
      'Barres All-on-4 et bridges complets en zircone multicouche avec caractérisation gingivale naturelle.',
    priceLabel: 'Barre dès 450.000 DT',
    imageUrl: ATELIER_MEDIA.workZirconiaArch,
    imageAlt: 'Bridge complet sur implant en zircone multicouche avec gencive caractérisée',
    spanClass: 'lg:col-span-7',
  },
  {
    id: 'emax-veneers',
    categoryId: 'zircone-vitro',
    kicker: 'Esthétique antérieure',
    title: 'Facettes & vitro-céramique',
    summary:
      'Restaurations sans métal ultra-fines alliant translucidité naturelle et adaptation marginale précise.',
    priceLabel: 'Dès 150.000 DT',
    imageUrl: ATELIER_MEDIA.workEmaxVeneers,
    imageAlt: 'Six facettes ultra-fines en vitro-céramique sur ardoise sombre',
    spanClass: 'lg:col-span-5',
  },
  {
    id: 'implant-abutment',
    categoryId: 'zircone-vitro',
    kicker: 'Implantologie CAD/CAM',
    title: 'Piliers & couronnes transvissées',
    summary:
      'Conception numérique sur embase titane garantissant une passivité et une intégration gingivale optimales.',
    priceLabel: 'Dès 100.000 DT',
    imageUrl: ATELIER_MEDIA.workImplantAbutment,
    imageAlt: 'Pilier implantaire en titane usiné et couronne transvissée en zircone',
    spanClass: 'lg:col-span-5',
  },
  {
    id: 'crown-bridge',
    categoryId: 'zircone-vitro',
    kicker: 'Prothèse conjointe',
    title: 'Couronnes & bridges zircone',
    summary:
      'Zircone monolithique ou stratifiée, stratification céramique main et morphologie occlusale équilibrée.',
    priceLabel: 'Dès 120.000 DT',
    imageUrl: ATELIER_MEDIA.workCrownBridge,
    imageAlt: 'Bridge zircone trois éléments et couronne antérieure céramique',
    spanClass: 'lg:col-span-7',
  },
];

export function ServicesBento({ onSelectCategory }: ServicesBentoProps) {
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});

  return (
    <section id="prestations" className="border-b border-[#DCE5EC] bg-[#EDF2F5] py-20 lg:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <Reveal className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-[0.1em] text-[#1F8286] uppercase">
              Nos réalisations & savoir-faire
            </p>
            <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#082A4E] sm:text-4xl [text-wrap:balance]">
              Haute précision esthétique et mécanique
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-[#4A5D70]">
            Découvrez nos travaux phares et sélectionnez un pôle technique pour consulter la
            grille officielle en dinars tunisiens.
          </p>
        </Reveal>

        {/* Photographic asymmetric bento showcase */}
        <StaggerGroup
          staggerDelay={0.09}
          className="mt-12 grid grid-cols-1 gap-5 lg:grid-cols-12"
        >
          {SHOWCASE_ITEMS.map((item) => {
            const failed = Boolean(imgErrors[item.id]);

            return (
              <StaggerItem key={item.id} className={item.spanClass}>
                <motion.button
                  type="button"
                  onClick={() => onSelectCategory(item.categoryId)}
                  whileHover={{ y: -4 }}
                  transition={{ duration: 0.25, ease: PRECISION_EASE }}
                  className="group relative flex h-[320px] w-full flex-col justify-end overflow-hidden rounded-2xl border border-[#DCE5EC] bg-[#061D36] text-left shadow-[0_14px_34px_-20px_rgba(8,42,78,0.28)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3BB0B5] focus-visible:ring-offset-2 sm:h-[360px]"
                >
                  {!failed ? (
                    <img
                      src={item.imageUrl}
                      alt={item.imageAlt}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setImgErrors((prev) => ({ ...prev, [item.id]: true }))
                      }
                      className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
                    />
                  ) : (
                    <div
                      className="absolute inset-0 bg-gradient-to-br from-[#051B31] via-[#082A4E] to-[#1F8286]/60"
                      aria-hidden="true"
                    />
                  )}

                  {/* Measured bottom contrast scrim */}
                  <div
                    className="absolute inset-0 bg-gradient-to-t from-[#041426]/95 via-[#041426]/42 to-transparent transition-opacity duration-300 group-hover:from-[#041426]"
                    aria-hidden="true"
                  />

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
                        <h3 className="font-display text-xl font-bold tracking-tight text-white sm:text-2xl">
                          {item.title}
                        </h3>
                        <p className="mt-1.5 max-w-lg text-sm leading-relaxed text-[#D7E4F0] line-clamp-2">
                          {item.summary}
                        </p>
                      </div>
                      <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white backdrop-blur-sm transition-all duration-200 group-hover:border-[#3BB0B5] group-hover:bg-[#3BB0B5] group-hover:text-[#041426]">
                        <ArrowRight
                          className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                          aria-hidden="true"
                        />
                      </span>
                    </div>
                  </div>
                </motion.button>
              </StaggerItem>
            );
          })}
        </StaggerGroup>
      </div>
    </section>
  );
}
