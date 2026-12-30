import { motion } from 'framer-motion';
import { ArrowRight, MessageCircle, Phone } from 'lucide-react';
import {
  COLLABORATION_ADVANTAGES,
  COLLABORATION_SCOPE,
  LAB_INFO,
} from '../data/catalog';
import {
  PRECISION_EASE,
  Reveal,
  StaggerGroup,
  StaggerItem,
} from './MotionPrimitives';
import { SectionBackdrop } from './SectionBackdrop';

interface CollaborationSectionProps {
  onRequestDiscoveryOffer: () => void;
}

export function CollaborationSection({ onRequestDiscoveryOffer }: CollaborationSectionProps) {
  return (
    <section
      id="collaboration"
      className="relative border-b border-[#082A4E]/[0.08] bg-transparent py-20 lg:py-24"
    >
      <SectionBackdrop variant="collaboration" />
      <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Header row */}
        <Reveal className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-[0.1em] text-[#1F8286] uppercase">
              Proposition de collaboration · Nouveaux cabinets
            </p>
            <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#082A4E] sm:text-4xl [text-wrap:balance]">
              Votre partenaire prothèses dentaires de précision
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#4a5d70] sm:text-[15px]">
              Fondé en {LAB_INFO.foundedYear}, notre laboratoire met son savoir-faire au service
              des praticiens pour livrer des prothèses fiables, esthétiques et dans les délais,
              afin que vos patients repartent satisfaits et que vous gagniez du temps au fauteuil.
            </p>
          </div>
        </Reveal>

        {/* Main 2-column architectural split */}
        <div className="mt-12 grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
          {/* Left: Direct interlocutor card with Dekhil Hamadi */}
          <Reveal
            x={-20}
            y={10}
            className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#06213E] via-[#051B31] to-[#031222] p-7 text-white ddl-shadow-dark sm:p-9 lg:col-span-5"
          >
            {/* Subtle architectural grid & ambient studio glows */}
            <div
              className="pointer-events-none absolute inset-0 ddl-grid-dark opacity-45 [mask-image:radial-gradient(circle_at_top_right,black,transparent_75%)]"
              aria-hidden="true"
            />
            <motion.div
              animate={{ opacity: [0.22, 0.38, 0.22], scale: [1, 1.08, 1] }}
              transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
              className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-[#3BB0B5]/28 blur-[80px]"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute -bottom-24 -left-16 h-60 w-60 rounded-full bg-[#E5C17B]/12 blur-[80px]"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#5CD0D5]/55 to-transparent"
              aria-hidden="true"
            />

            <div className="relative">
              <p className="text-xs font-semibold tracking-[0.1em] text-[#E5C17B] uppercase">
                Accompagnement dédié
              </p>

              <h3 className="mt-4 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
                DEKHIL DENTAL LAB
              </h3>
              <p className="mt-1 text-sm font-medium text-[#5CD0D5]">
                Votre laboratoire partenaire
              </p>

              <p className="mt-5 text-sm leading-relaxed text-white/80">
                Un échange direct avec le prothésiste pour chaque empreinte numérique ou physique,
                du diagnostic esthétique à la livraison express au cabinet. Disponible pour vous
                rencontrer quelques minutes ou étudier votre premier cas.
              </p>

              <div className="mt-7 border-t border-white/15 pt-6 text-sm text-white/75">
                <p className="text-xs font-medium uppercase tracking-[0.08em] text-[#E5C17B]">
                  Premier cas sans engagement
                </p>
                <p className="mt-1.5 leading-relaxed">
                  L’offre de découverte −50 % sur votre première commande est activable directement
                  depuis le formulaire de demande.
                </p>
              </div>
            </div>

            <div className="relative mt-8 flex flex-col gap-3">
              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.97 }}
                transition={{ duration: 0.18, ease: PRECISION_EASE }}
                onClick={onRequestDiscoveryOffer}
                className="group inline-flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-b from-[#52C6CB] to-[#34A4A9] px-5 py-3.5 text-sm font-bold text-[#041426] shadow-[0_12px_28px_-10px_rgba(59,176,181,0.7),inset_0_1px_0_rgba(255,255,255,0.42)] hover:from-[#67D5DA] hover:to-[#3BB0B5] transition-all cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5CD0D5]"
              >
                <span>Démarrer une collaboration</span>
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </motion.button>

              <div className="grid grid-cols-2 gap-2.5">
                <motion.a
                  href={LAB_INFO.whatsapp.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  whileTap={{ scale: 0.97 }}
                  className="inline-flex items-center justify-center gap-2 rounded-md border border-white/25 px-3 py-2.5 text-sm font-medium text-white hover:bg-white/10 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3bb0b5]"
                >
                  <MessageCircle className="h-4 w-4 text-[#5cd0d5]" aria-hidden="true" />
                  <span>WhatsApp</span>
                </motion.a>
                <motion.a
                  href={LAB_INFO.phones[0].href}
                  whileTap={{ scale: 0.97 }}
                  className="inline-flex items-center justify-center gap-2 rounded-md border border-white/25 px-3 py-2.5 text-sm font-medium text-white hover:bg-white/10 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3bb0b5]"
                >
                  <Phone className="h-4 w-4 text-[#5cd0d5]" aria-hidden="true" />
                  <span className="font-mono tabular-nums">{LAB_INFO.phones[0].display}</span>
                </motion.a>
              </div>
            </div>
          </Reveal>

          {/* Right: Why work with us + What we propose */}
          <div className="flex flex-col justify-between gap-8 lg:col-span-7">
            {/* 4 Reasons to work together */}
            <div>
              <Reveal>
                <h3 className="text-base font-bold text-[#082a4e]">
                  Pourquoi travailler avec nous
                </h3>
              </Reveal>
              <StaggerGroup
                staggerDelay={0.07}
                className="mt-5 grid grid-cols-1 gap-4 border-t border-[#dce5ec] pt-6 sm:grid-cols-2"
              >
                {COLLABORATION_ADVANTAGES.map((adv) => (
                  <StaggerItem
                    key={adv.index}
                    className="group rounded-xl border border-[#dce5ec]/80 bg-white/85 p-4 transition-all duration-250 hover:border-[#3BB0B5]/55 hover:bg-white hover:shadow-[0_12px_26px_-16px_rgba(8,42,78,0.2)]"
                  >
                    <p className="font-mono text-xs font-bold tabular-nums text-[#1f8286]">
                      {adv.index}
                    </p>
                    <h4 className="mt-1.5 text-[15px] font-bold text-[#082a4e] transition-colors group-hover:text-[#1f8286]">
                      {adv.title}
                    </h4>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#4a5d70]">
                      {adv.description}
                    </p>
                  </StaggerItem>
                ))}
              </StaggerGroup>
            </div>

            {/* Scope summary mirroring the commercial proposal */}
            <Reveal
              delay={0.14}
              className="rounded-2xl border border-[#dce5ec] bg-white p-6 ddl-shadow-studio sm:p-7"
            >
              <h3 className="text-base font-bold text-[#082a4e]">
                Ce que nous proposons à votre cabinet
              </h3>
              <dl className="mt-4 divide-y divide-[#ebf1f5]">
                {COLLABORATION_SCOPE.map((row) => (
                  <div
                    key={row.title}
                    className="grid grid-cols-1 gap-1 py-3.5 transition-colors hover:bg-[#F4F7F9]/80 -mx-3 px-3 rounded-lg sm:grid-cols-12 sm:gap-4"
                  >
                    <dt className="text-sm font-semibold text-[#082a4e] sm:col-span-5">
                      {row.title}
                    </dt>
                    <dd className="text-sm leading-relaxed text-[#4a5d70] sm:col-span-7">
                      {row.detail}
                    </dd>
                  </div>
                ))}
              </dl>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
