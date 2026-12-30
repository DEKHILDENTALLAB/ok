import { LAB_INFO } from '../data/catalog';
import { Reveal } from './MotionPrimitives';

interface FooterProps {
  onOpenAdmin?: () => void;
}

export function Footer({ onOpenAdmin }: FooterProps) {
  return (
    <footer className="relative overflow-hidden border-t border-white/10 bg-gradient-to-b from-[#061F39] via-[#04162A] to-[#020D1A] text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#3BB0B5]/55 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#3BB0B5]/10 blur-[100px]"
      />
      <Reveal y={14} className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-10 md:flex-row md:items-start">
          <div>
            <div className="inline-flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white p-1.5 shadow-[0_8px_24px_-8px_rgba(0,0,0,0.45)] ring-1 ring-white/20">
                <img
                  src={LAB_INFO.logoUrl}
                  alt=""
                  aria-hidden="true"
                  className="h-full w-full object-contain"
                  referrerPolicy="no-referrer"
                />
              </div>
              <p className="font-display text-lg font-extrabold tracking-tight text-white">
                {LAB_INFO.name}
              </p>
            </div>
            <p className="mt-3 text-sm text-[#C7D7E6]">
              {LAB_INFO.subtitle}
              <span className="mx-2 text-[#5CD0D5]/60" aria-hidden="true">
                ·
              </span>
              Depuis {LAB_INFO.foundedYear}
            </p>
            <p className="mt-2.5 text-sm text-[#9EB5C7]">{LAB_INFO.addressLine}</p>
            <p className="mt-1 text-sm text-[#9EB5C7]">
              <a
                href={`mailto:${LAB_INFO.email}`}
                className="hover:text-white transition-colors"
              >
                {LAB_INFO.email}
              </a>
              <span className="mx-2 text-white/30" aria-hidden="true">
                ·
              </span>
              <a
                href={LAB_INFO.phones[0].href}
                className="font-mono tabular-nums text-[#5CD0D5] hover:text-white transition-colors"
              >
                {LAB_INFO.phones[0].display}
              </a>
            </p>
          </div>

          <nav aria-label="Navigation pied de page" className="flex flex-wrap gap-x-6 gap-y-3 text-sm">
            <a href="#prestations" className="text-[#C7D7E6] hover:text-white transition-colors">
              Réalisations
            </a>
            <a href="#collaboration" className="text-[#C7D7E6] hover:text-white transition-colors">
              Collaboration
            </a>
            <a href="#tarifs" className="text-[#C7D7E6] hover:text-white transition-colors">
              Tarifs
            </a>
            <a href="#engagement" className="text-[#C7D7E6] hover:text-white transition-colors">
              Atelier
            </a>
            <a href="#contact" className="text-[#C7D7E6] hover:text-white transition-colors">
              Contact
            </a>
            <a
              href={LAB_INFO.proposalPdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#C7D7E6] hover:text-white transition-colors"
            >
              Proposition PDF
            </a>
            <a
              href={LAB_INFO.priceListPdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#5CD0D5] hover:text-white transition-colors"
            >
              Liste des prix (PDF)
            </a>
            <a
              href="#admin"
              onClick={(e) => {
                if (onOpenAdmin) {
                  e.preventDefault();
                  onOpenAdmin();
                }
              }}
              className="text-[#9EB5C7] hover:text-white transition-colors"
            >
              Administration
            </a>
          </nav>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-white/12 pt-6 text-xs text-[#9EB5C7] sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} {LAB_INFO.name}. Tous droits réservés.</p>
          <p className="font-medium text-[#E5C17B]">
            Professionnalisme
            <span className="mx-2 text-[#5CD0D5]/70" aria-hidden="true">
              ·
            </span>
            Précision
            <span className="mx-2 text-[#5CD0D5]/70" aria-hidden="true">
              ·
            </span>
            Qualité
            <span className="mx-2 text-[#5CD0D5]/70" aria-hidden="true">
              ·
            </span>
            Engagement
          </p>
        </div>
      </Reveal>
    </footer>
  );
}
