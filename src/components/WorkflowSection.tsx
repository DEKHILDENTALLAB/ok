import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Download, Phone } from 'lucide-react';
import { LAB_INFO, WORKFLOW_STEPS } from '../data/catalog';
import {
  PRECISION_EASE,
  Reveal,
} from './MotionPrimitives';
import { SectionBackdrop } from './SectionBackdrop';

export function WorkflowSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [studioImgError, setStudioImgError] = useState(false);

  const activeStep = WORKFLOW_STEPS[activeIndex] ?? WORKFLOW_STEPS[0];

  return (
    <section id="engagement" className="relative overflow-hidden border-b border-[#082A4E]/[0.08] bg-transparent py-20 lg:py-24">
      <SectionBackdrop variant="engagement" />
      <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left: Branded Dekhil Dental Lab CAD/CAM image with active step bar below */}
          <Reveal x={-18} y={10} className="lg:col-span-6">
            <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-[#DCE5EC] bg-white ddl-shadow-studio">
              <div className="relative aspect-square w-full overflow-hidden bg-white">
                {!studioImgError ? (
                  <img
                    src="/assets/aistudio/Gemini_Generated_Image_a5e10faa5954b1ea_3aa66f41.jpeg"
                    alt="Dekhil Dental Lab — laboratoire de prothèse dentaire, impression 3D, fraisage CNC zircone et céramique"
                    onError={() => setStudioImgError(true)}
                    className="h-full w-full object-contain transition-transform duration-700 hover:scale-[1.02]"
                  />
                ) : (
                  <div
                    className="h-full w-full bg-gradient-to-br from-[#051B31] via-[#082A4E] to-[#1F8286]/60"
                    aria-hidden="true"
                  />
                )}
              </div>

              <div className="mt-auto border-t border-[#DCE5EC] bg-[#04162A] px-5 py-4 sm:px-6 sm:py-5">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeStep.index}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5 }}
                    transition={{ duration: 0.24, ease: PRECISION_EASE }}
                    className="flex items-baseline gap-3.5"
                  >
                    <span className="font-mono text-2xl font-bold tabular-nums text-[#5CD0D5]">
                      {activeStep.index}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white">{activeStep.title}</p>
                      <p className="mt-1 text-xs leading-relaxed text-[#C7D7E6]">
                        {activeStep.description}
                      </p>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </Reveal>

          {/* Right: Editorial intro + interactive 4-step list */}
          <Reveal x={18} y={10} delay={0.08} className="flex flex-col justify-center lg:col-span-6">
            <p className="text-xs font-semibold tracking-[0.1em] text-[#1F8286] uppercase">
              Processus maîtrisé · Atelier CAD/CAM
            </p>
            <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#082A4E] sm:text-4xl [text-wrap:balance]">
              De l’empreinte à la pose au fauteuil
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#4A5D70] sm:text-[15px]">
              Tous nos travaux fixes et amovibles suivent un protocole numérique structuré pour
              sécuriser l’adaptation clinique et fluidifier nos échanges.
            </p>

            <div className="mt-8 space-y-2.5">
              {WORKFLOW_STEPS.map((step, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={step.index}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    onMouseEnter={() => setActiveIndex(idx)}
                    className={`group flex w-full items-start gap-4 rounded-xl border px-4 py-4 text-left transition-all duration-250 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#3BB0B5] ${
                      isActive
                        ? 'border-[#3BB0B5]/50 bg-white shadow-[0_12px_28px_-16px_rgba(8,42,78,0.24)]'
                        : 'border-transparent bg-white/45 hover:border-[#DCE5EC] hover:bg-white/85'
                    }`}
                  >
                    <span
                      className={`mt-0.5 font-mono text-sm font-bold tabular-nums transition-colors ${
                        isActive ? 'text-[#1F8286]' : 'text-[#8EA0B2] group-hover:text-[#082A4E]'
                      }`}
                    >
                      {step.index}
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3
                        className={`text-[15px] font-bold transition-colors ${
                          isActive ? 'text-[#082A4E]' : 'text-[#36414D]'
                        }`}
                      >
                        {step.title}
                      </h3>
                      <p className="mt-1 text-sm leading-relaxed text-[#4A5D70]">
                        {step.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </Reveal>
        </div>

        {/* Focused dark navy editorial callout */}
        <Reveal
          delay={0.1}
          className="relative mt-16 overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#072342] via-[#051B31] to-[#031222] p-8 text-white ddl-shadow-dark sm:p-10 lg:p-12"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 ddl-grid-dark opacity-45 [mask-image:radial-gradient(ellipse_70%_90%_at_80%_40%,black,transparent_75%)]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#E5C17B]/50 to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#3BB0B5]/20 blur-[90px]"
          />
          <motion.div
            animate={{ x: ['-30%', '130%'] }}
            transition={{ duration: 8, repeat: Infinity, repeatDelay: 6, ease: 'easeInOut' }}
            className="pointer-events-none absolute inset-y-0 w-44 -skew-x-12 bg-gradient-to-r from-transparent via-[#3BB0B5]/12 to-transparent"
            aria-hidden="true"
          />

          <div className="relative flex flex-col justify-between gap-8 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <p className="text-xs font-semibold tracking-[0.12em] text-[#E5C17B] uppercase">
                Partenariat cabinets dentaires
              </p>
              <h3 className="mt-2 font-display text-2xl font-bold tracking-tight sm:text-3xl [text-wrap:balance]">
                Un cas complexe, un bridge sur implant ou une demande urgente ?
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[#D7E4F0] sm:text-[15px]">
                Discutez directement avec notre équipe technique pour définir les matériaux, les
                délais et les étapes d’essai adaptés à votre patient.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row lg:flex-col shrink-0">
              <motion.a
                href={LAB_INFO.phones[0].href}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.97 }}
                transition={{ duration: 0.18, ease: PRECISION_EASE }}
                className="inline-flex items-center justify-center gap-2 rounded-md bg-[#3BB0B5] px-5 py-3 text-sm font-semibold text-[#041426] hover:bg-[#5CD0D5] transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5CD0D5]"
              >
                <Phone className="h-4 w-4" aria-hidden="true" />
                <span className="font-mono tabular-nums">
                  Appeler : {LAB_INFO.phones[0].display}
                </span>
              </motion.a>
              <motion.a
                href={LAB_INFO.priceListPdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.97 }}
                transition={{ duration: 0.18, ease: PRECISION_EASE }}
                className="inline-flex items-center justify-center gap-2 rounded-md border border-white/25 bg-white/5 px-5 py-3 text-sm font-medium text-white hover:bg-white/10 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5CD0D5]"
              >
                <Download className="h-4 w-4 text-[#5CD0D5]" aria-hidden="true" />
                <span>Garder la grille PDF</span>
              </motion.a>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
