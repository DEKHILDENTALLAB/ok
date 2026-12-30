import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Handshake } from 'lucide-react';
import { PRECISION_EASE, Reveal } from './MotionPrimitives';
import { SectionBackdrop } from './SectionBackdrop';

interface PartnerBrand {
  id: string;
  name: string;
  specialty: string;
  origin: string;
  logoSrc?: string;
  logoClassName?: string;
  /** True when the brand is an official sub-brand of Dentsply Sirona without a standalone open logo */
  parentGroupLabel?: string;
  parentLogoSrc?: string;
}

const PARTNERS: PartnerBrand[] = [
  {
    id: '3shape',
    name: '3Shape',
    specialty: 'Scanners 3D & logiciels CAO/FAO dentaires',
    origin: 'Danemark',
    logoSrc: '/assets/partners/3shape.svg',
    logoClassName: 'h-7 w-auto max-w-[132px]',
  },
  {
    id: 'shining-3d',
    name: 'Shining 3D',
    specialty: 'Numérisation intra-orale & de laboratoire',
    origin: 'Chine',
    logoSrc: '/assets/partners/shining-3d-horiz.png',
    logoClassName: 'h-9 w-auto max-w-[138px]',
  },
  {
    id: 'vita',
    name: 'VITA',
    specialty: 'Teintiers Lumin Vacuum & céramiques dentaires',
    origin: 'Allemagne',
    logoSrc: '/assets/partners/vita.jpg',
    logoClassName: 'h-9 w-auto max-w-[110px] mix-blend-multiply',
  },
  {
    id: 'sirona',
    name: 'Sirona',
    specialty: 'Systèmes CAD/CAM & usinage de précision',
    origin: 'Allemagne',
    logoSrc: '/assets/partners/sirona.svg',
    logoClassName: 'h-9 w-auto max-w-[130px]',
  },
  {
    id: 'ivoclar',
    name: 'Ivoclar',
    specialty: 'Vitro-céramique IPS e.max & matériaux esthétiques',
    origin: 'Liechtenstein',
    logoSrc: '/assets/partners/ivoclar.png',
    logoClassName: 'h-7 w-auto max-w-[126px]',
  },
  {
    id: 'zubler',
    name: 'Zubler',
    specialty: 'Fours à céramique & équipements de laboratoire',
    origin: 'Allemagne',
    logoSrc: '/assets/partners/zubler.png',
    logoClassName: 'h-7 w-auto max-w-[124px]',
  },
  {
    id: 'sprintray',
    name: 'SprintRay',
    specialty: 'Impression 3D dentaire haute précision',
    origin: 'États-Unis',
    logoSrc: '/assets/partners/sprintray-white.png',
    logoClassName: 'h-6 w-auto max-w-[132px] brightness-0',
  },
  {
    id: 'shofu',
    name: 'Shofu',
    specialty: 'Céramiques stratifiées, polissoirs & caractérisation',
    origin: 'Japon',
    logoSrc: '/assets/partners/shofu.png',
    logoClassName: 'h-10 w-10',
  },
  {
    id: 'dentaurum',
    name: 'Dentaurum',
    specialty: 'Alliages chrome-cobalt, orthodontie & implantologie',
    origin: 'Allemagne',
    logoSrc: '/assets/partners/dentaurum.svg',
    logoClassName: 'h-8 w-auto max-w-[132px]',
  },
  {
    id: 'ceramco',
    name: 'Ceramco',
    specialty: 'Porcelaines céramo-métalliques de référence (gamme Dentsply Sirona)',
    origin: 'États-Unis',
    parentGroupLabel: 'Dentsply Sirona',
    parentLogoSrc: '/assets/partners/dentsply-sirona.svg',
  },
  {
    id: 'degudent',
    name: 'DeguDent',
    specialty: 'Alliages nobles, céramiques & zircone (gamme Dentsply Sirona)',
    origin: 'Allemagne',
    parentGroupLabel: 'Dentsply Sirona',
    parentLogoSrc: '/assets/partners/dentsply-sirona.svg',
  },
  {
    id: 'deprag',
    name: 'Deprag',
    specialty: 'Fraiseuses CNC & technologies d’usinage',
    origin: 'Allemagne',
    logoSrc: '/assets/partners/deprag.svg',
    logoClassName: 'h-8 w-auto max-w-[136px]',
  },
  {
    id: 'dental-direkt',
    name: 'Dental Direkt',
    specialty: 'Disques zircone multicouches certifiés',
    origin: 'Allemagne',
    logoSrc: '/assets/partners/dental-direkt.svg',
    logoClassName: 'h-9 w-auto max-w-[136px]',
  },
];

const FIRST_ROW = PARTNERS.slice(0, 7);
const SECOND_ROW = PARTNERS.slice(7);

interface PartnerChipProps {
  partner: PartnerBrand;
  isSelected: boolean;
  onActivate: (partner: PartnerBrand) => void;
  onDeactivate: () => void;
}

function PartnerChip({ partner, isSelected, onActivate, onDeactivate }: PartnerChipProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <button
      type="button"
      onMouseEnter={() => onActivate(partner)}
      onMouseLeave={onDeactivate}
      onFocus={() => onActivate(partner)}
      onBlur={onDeactivate}
      onClick={() => onActivate(partner)}
      aria-label={`${partner.name} — ${partner.specialty}`}
      className={`group flex h-[72px] min-w-[172px] shrink-0 items-center justify-center rounded-2xl border px-7 transition-all duration-300 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3BB0B5] ${
        isSelected
          ? 'border-[#3BB0B5] bg-white shadow-[0_14px_32px_-12px_rgba(8,42,78,0.28)] -translate-y-1'
          : 'border-[#DCE5EC]/85 bg-white shadow-[0_4px_16px_-8px_rgba(8,42,78,0.1)] hover:border-[#3BB0B5]/70 hover:-translate-y-1 hover:shadow-[0_14px_30px_-14px_rgba(8,42,78,0.24)]'
      }`}
    >
      <div className="flex items-center justify-center opacity-85 grayscale-[35%] transition-all duration-300 group-hover:opacity-100 group-hover:grayscale-0">
        {partner.logoSrc && !imgFailed ? (
          <img
            src={partner.logoSrc}
            alt={partner.name}
            draggable={false}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className={`object-contain select-none ${partner.logoClassName ?? 'h-8 w-auto max-w-[132px]'}`}
          />
        ) : partner.parentLogoSrc && !imgFailed ? (
          <span className="flex flex-col items-center leading-none">
            <span className="font-display text-[15px] font-extrabold tracking-[0.04em] text-[#082A4E]">
              {partner.name}
            </span>
            <img
              src={partner.parentLogoSrc}
              alt={partner.parentGroupLabel ?? 'Dentsply Sirona'}
              draggable={false}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="mt-1 h-3.5 w-auto object-contain opacity-75 select-none"
            />
          </span>
        ) : (
          <span className="font-display text-[15px] font-extrabold tracking-[0.05em] text-[#082A4E]">
            {partner.name}
          </span>
        )}
      </div>
    </button>
  );
}

export function PartnersMarquee() {
  const [activePartner, setActivePartner] = useState<PartnerBrand | null>(null);

  return (
    <section
      id="partenaires"
      className="relative overflow-hidden border-b border-[#082A4E]/[0.1] bg-transparent py-20 lg:py-24"
    >
      <SectionBackdrop variant="partenaires" />
      <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <Reveal className="flex flex-col items-center justify-between gap-4 text-center md:flex-row md:text-left">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#1F8286]">
              <Handshake className="h-4 w-4" aria-hidden="true" />
              <span>Nos partenaires & fournisseurs</span>
            </p>
            <h2 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-[#082A4E] sm:text-3xl [text-wrap:balance]">
              Matériaux et technologies certifiés
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-[#3D5266]">
            Nous collaborons avec les fabricants internationaux de référence pour garantir
            biocompatibilité, teinte juste et durabilité mécanique.
          </p>
        </Reveal>
      </div>

      {/* Dual-row seamless animated marquee with alpha edge mask */}
      <div className="ddl-marquee-wrapper relative mt-12 space-y-5 [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">

        {/* Row 1 — scrolls left */}
        <div className="flex overflow-hidden">
          <div className="ddl-marquee-left flex w-max items-center gap-4 pr-4">
            {[...FIRST_ROW, ...FIRST_ROW, ...FIRST_ROW, ...FIRST_ROW].map((partner, idx) => (
              <PartnerChip
                key={`r1-${partner.id}-${idx}`}
                partner={partner}
                isSelected={activePartner?.id === partner.id}
                onActivate={setActivePartner}
                onDeactivate={() => setActivePartner(null)}
              />
            ))}
          </div>
        </div>

        {/* Row 2 — scrolls right */}
        <div className="flex overflow-hidden">
          <div className="ddl-marquee-right flex w-max items-center gap-4 pr-4">
            {[...SECOND_ROW, ...SECOND_ROW, ...SECOND_ROW, ...SECOND_ROW].map((partner, idx) => (
              <PartnerChip
                key={`r2-${partner.id}-${idx}`}
                partner={partner}
                isSelected={activePartner?.id === partner.id}
                onActivate={setActivePartner}
                onDeactivate={() => setActivePartner(null)}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Interactive partner specialty caption */}
      <div className="mx-auto mt-7 flex h-7 max-w-6xl items-center justify-center px-4 text-center sm:px-6 lg:px-8">
        <AnimatePresence mode="wait">
          {activePartner ? (
            <motion.p
              key={activePartner.id}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: PRECISION_EASE }}
              className="text-xs font-medium text-[#4A5D70]"
            >
              <strong className="font-semibold text-[#082A4E]">{activePartner.name}</strong>
              <span className="mx-2 text-[#B9CBD8]" aria-hidden="true">
                ·
              </span>
              <span>{activePartner.specialty}</span>
              <span className="mx-2 text-[#B9CBD8]" aria-hidden="true">
                ·
              </span>
              <span className="font-mono text-[11px] text-[#1F8286]">{activePartner.origin}</span>
            </motion.p>
          ) : (
            <motion.p
              key="default-hint"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="text-xs text-[#8EA0B2]"
            >
              Survolez un partenaire pour suspendre le défilement et voir sa spécialité.
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
