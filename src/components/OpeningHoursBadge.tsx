import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { CalendarDays, Clock, Sparkles, X } from 'lucide-react';
import { PRECISION_EASE } from './MotionPrimitives';

const OPEN_HOUR = 8;
const CLOSE_HOUR = 18;
const TUNIS_TIMEZONE = 'Africa/Tunis';

const WEEKDAY_INDEX: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

const WEEKDAY_NAMES_FR = [
  'dimanche',
  'lundi',
  'mardi',
  'mercredi',
  'jeudi',
  'vendredi',
  'samedi',
] as const;

export type HolidayId = 'nouvel_an' | 'aid_el_fitr' | 'fete_travail' | 'aid_el_adha';

interface HolidayDefinition {
  id: HolidayId;
  label: string;
  scheduleLabel: string;
  greetingTitle: string;
  greetingSubtitle: string;
  greetingMessage: string;
  accentGradient: string;
}

const HOLIDAY_DEFINITIONS: Record<HolidayId, HolidayDefinition> = {
  nouvel_an: {
    id: 'nouvel_an',
    label: 'Jour de l’An',
    scheduleLabel: '1er janvier',
    greetingTitle: 'Bonne et heureuse année !',
    greetingSubtitle: 'Nouvelle année · Meilleurs vœux',
    greetingMessage:
      'Toute l’équipe de Dekhil Dental Lab vous adresse ses vœux les plus chaleureux de santé, de bonheur et de réussite pour cette nouvelle année. Merci pour votre confiance et votre fidélité !',
    accentGradient: 'from-[#082A4E] via-[#0F3B69] to-[#1F8286]',
  },
  aid_el_fitr: {
    id: 'aid_el_fitr',
    label: 'Aïd el-Fitr',
    scheduleLabel: '2 jours',
    greetingTitle: 'Aïd Moubarak Saïd !',
    greetingSubtitle: 'Aïd el-Fitr · 2 jours fériés',
    greetingMessage:
      'À l’occasion de l’Aïd el-Fitr, toute l’équipe de Dekhil Dental Lab vous souhaite, ainsi qu’à vos proches et à vos patients, un joyeux Aïd rempli de paix, de joie et de prospérité.',
    accentGradient: 'from-[#082A4E] via-[#134E5E] to-[#3BB0B5]',
  },
  fete_travail: {
    id: 'fete_travail',
    label: 'Fête du Travail',
    scheduleLabel: '1er mai',
    greetingTitle: 'Bonne Fête du Travail !',
    greetingSubtitle: '1er Mai · Journée internationale des travailleurs',
    greetingMessage:
      'En ce 1er mai, Dekhil Dental Lab salue le savoir-faire, la passion et l’engagement quotidien de tous les praticiens et équipes dentaires. Nous vous souhaitons une excellente journée de repos !',
    accentGradient: 'from-[#082A4E] via-[#0F3B69] to-[#1F8286]',
  },
  aid_el_adha: {
    id: 'aid_el_adha',
    label: 'Aïd el-Adha',
    scheduleLabel: '2 jours',
    greetingTitle: 'Aïd el-Adha Moubarak !',
    greetingSubtitle: 'Aïd el-Adha · 2 jours fériés',
    greetingMessage:
      'À l’occasion de l’Aïd el-Adha, toute l’équipe de Dekhil Dental Lab vous présente ses meilleurs vœux de santé, de sérénité et de réussite. Que cette fête apporte joie et bonheur dans vos foyers.',
    accentGradient: 'from-[#082A4E] via-[#134E5E] to-[#3BB0B5]',
  },
};

const HOLIDAY_LIST: HolidayDefinition[] = [
  HOLIDAY_DEFINITIONS.nouvel_an,
  HOLIDAY_DEFINITIONS.aid_el_fitr,
  HOLIDAY_DEFINITIONS.fete_travail,
  HOLIDAY_DEFINITIONS.aid_el_adha,
];

// Fallback Tunisia dates for lunar Eid holidays if browser lacks islamic-umalqura ICU calendar
const LUNAR_FALLBACK_DATES: Record<string, { id: HolidayId; dayNumber: 1 | 2 }> = {
  '2026-03-20': { id: 'aid_el_fitr', dayNumber: 1 },
  '2026-03-21': { id: 'aid_el_fitr', dayNumber: 2 },
  '2026-05-27': { id: 'aid_el_adha', dayNumber: 1 },
  '2026-05-28': { id: 'aid_el_adha', dayNumber: 2 },
  '2027-03-09': { id: 'aid_el_fitr', dayNumber: 1 },
  '2027-03-10': { id: 'aid_el_fitr', dayNumber: 2 },
  '2027-05-16': { id: 'aid_el_adha', dayNumber: 1 },
  '2027-05-17': { id: 'aid_el_adha', dayNumber: 2 },
  '2028-02-26': { id: 'aid_el_fitr', dayNumber: 1 },
  '2028-02-27': { id: 'aid_el_fitr', dayNumber: 2 },
  '2028-05-05': { id: 'aid_el_adha', dayNumber: 1 },
  '2028-05-06': { id: 'aid_el_adha', dayNumber: 2 },
  '2029-02-14': { id: 'aid_el_fitr', dayNumber: 1 },
  '2029-02-15': { id: 'aid_el_fitr', dayNumber: 2 },
  '2029-04-24': { id: 'aid_el_adha', dayNumber: 1 },
  '2029-04-25': { id: 'aid_el_adha', dayNumber: 2 },
  '2030-02-04': { id: 'aid_el_fitr', dayNumber: 1 },
  '2030-02-05': { id: 'aid_el_fitr', dayNumber: 2 },
  '2030-04-13': { id: 'aid_el_adha', dayNumber: 1 },
  '2030-04-14': { id: 'aid_el_adha', dayNumber: 2 },
};

interface ActiveHolidayInfo {
  definition: HolidayDefinition;
  dayLabel?: string;
}

function getTunisDateParts(date: Date): {
  year: number;
  month: number;
  day: number;
  weekday: number;
  hour: number;
  minute: number;
} {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: TUNIS_TIMEZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(date);

    const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value;
    return {
      year: Number.parseInt(get('year') ?? String(date.getFullYear()), 10),
      month: Number.parseInt(get('month') ?? String(date.getMonth() + 1), 10),
      day: Number.parseInt(get('day') ?? String(date.getDate()), 10),
      weekday: WEEKDAY_INDEX[get('weekday') ?? 'Mon'] ?? date.getDay(),
      hour: Number.parseInt(get('hour') ?? String(date.getHours()), 10) % 24,
      minute: Number.parseInt(get('minute') ?? String(date.getMinutes()), 10),
    };
  } catch {
    return {
      year: date.getFullYear(),
      month: date.getMonth() + 1,
      day: date.getDate(),
      weekday: date.getDay(),
      hour: date.getHours(),
      minute: date.getMinutes(),
    };
  }
}

function getHolidayForDate(date: Date): ActiveHolidayInfo | null {
  const { year, month, day } = getTunisDateParts(date);

  if (month === 1 && day === 1) {
    return { definition: HOLIDAY_DEFINITIONS.nouvel_an };
  }
  if (month === 5 && day === 1) {
    return { definition: HOLIDAY_DEFINITIONS.fete_travail };
  }

  // Prefer ICU Hijri Umm al-Qura calendar for all future years
  try {
    const hijriParts = new Intl.DateTimeFormat('en-TN-u-ca-islamic-umalqura', {
      timeZone: TUNIS_TIMEZONE,
      month: 'numeric',
      day: 'numeric',
    }).formatToParts(date);

    const hMonth = Number.parseInt(hijriParts.find((p) => p.type === 'month')?.value ?? '', 10);
    const hDay = Number.parseInt(hijriParts.find((p) => p.type === 'day')?.value ?? '', 10);

    if (hMonth === 10 && (hDay === 1 || hDay === 2)) {
      return {
        definition: HOLIDAY_DEFINITIONS.aid_el_fitr,
        dayLabel: `Jour ${hDay}/2`,
      };
    }
    if (hMonth === 12 && (hDay === 10 || hDay === 11)) {
      return {
        definition: HOLIDAY_DEFINITIONS.aid_el_adha,
        dayLabel: `Jour ${hDay === 10 ? 1 : 2}/2`,
      };
    }
  } catch {
    // Fall through to static lookup table
  }

  const isoKey = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  const fallback = LUNAR_FALLBACK_DATES[isoKey];
  if (fallback) {
    return {
      definition: HOLIDAY_DEFINITIONS[fallback.id],
      dayLabel: `Jour ${fallback.dayNumber}/2`,
    };
  }

  return null;
}

function getNextOpeningDetail(now: Date): string {
  for (let offset = 1; offset <= 7; offset += 1) {
    const probe = new Date(now.getTime() + offset * 24 * 60 * 60 * 1000);
    const { weekday } = getTunisDateParts(probe);
    const isWeekday = weekday >= 1 && weekday <= 5;
    if (isWeekday && !getHolidayForDate(probe)) {
      const dayText = offset === 1 ? 'demain' : WEEKDAY_NAMES_FR[weekday];
      return `Reprise ${dayText} à 0${OPEN_HOUR}h00`;
    }
  }
  return `Lun–Ven · 0${OPEN_HOUR}h00 – ${CLOSE_HOUR}h00`;
}

interface LabHoursStatus {
  isOpen: boolean;
  timeLabel: string;
  detailLabel: string;
  holiday: ActiveHolidayInfo | null;
}

function getLabHoursStatus(now: Date = new Date()): LabHoursStatus {
  const { weekday, hour, minute } = getTunisDateParts(now);
  const timeLabel = `${String(hour).padStart(2, '0')}h${String(minute).padStart(2, '0')}`;
  const holiday = getHolidayForDate(now);
  const isWeekday = weekday >= 1 && weekday <= 5;

  if (holiday) {
    return {
      isOpen: false,
      timeLabel,
      holiday,
      detailLabel: `Fermé (${holiday.definition.label}${
        holiday.dayLabel ? ` · ${holiday.dayLabel}` : ''
      }) · ${getNextOpeningDetail(now)}`,
    };
  }

  const isOpen = isWeekday && hour >= OPEN_HOUR && hour < CLOSE_HOUR;
  let detailLabel: string;
  if (isOpen) {
    detailLabel = `Ferme à ${CLOSE_HOUR}h00`;
  } else if (isWeekday && hour < OPEN_HOUR) {
    detailLabel = `Ouvre aujourd’hui à 0${OPEN_HOUR}h00`;
  } else {
    detailLabel = getNextOpeningDetail(now);
  }

  return { isOpen, timeLabel, detailLabel, holiday: null };
}

export function useLabHoursStatus(): LabHoursStatus {
  const [status, setStatus] = useState<LabHoursStatus>(() => getLabHoursStatus());

  useEffect(() => {
    const update = () => setStatus(getLabHoursStatus());
    const id = window.setInterval(update, 30_000);
    return () => window.clearInterval(id);
  }, []);

  return status;
}

interface OpeningHoursBadgeProps {
  variant?: 'header' | 'drawer';
}

const SPARKLE_POSITIONS = [
  { left: '10%', top: '16%', delay: 0 },
  { left: '24%', top: '76%', delay: 0.25 },
  { left: '48%', top: '12%', delay: 0.45 },
  { left: '72%', top: '20%', delay: 0.15 },
  { left: '88%', top: '68%', delay: 0.35 },
  { left: '62%', top: '82%', delay: 0.55 },
];

export function OpeningHoursBadge({ variant = 'header' }: OpeningHoursBadgeProps) {
  const { isOpen, timeLabel, detailLabel, holiday } = useLabHoursStatus();
  const [open, setOpen] = useState(false);
  const [greetingHoliday, setGreetingHoliday] = useState<ActiveHolidayInfo | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open || variant !== 'header') return;
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [open, variant]);

  useEffect(() => {
    if (!greetingHoliday) return;
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setGreetingHoliday(null);
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [greetingHoliday]);

  const greetingModal =
    typeof document !== 'undefined'
      ? createPortal(
          <AnimatePresence>
            {greetingHoliday && (
              <motion.div
                key="holiday-greeting-backdrop"
                role="dialog"
                aria-modal="true"
                aria-labelledby="holiday-greeting-title"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                onClick={(e) => {
                  if (e.target === e.currentTarget) setGreetingHoliday(null);
                }}
                className="no-print fixed inset-0 z-[70] flex items-center justify-center bg-[#082A4E]/55 p-4 backdrop-blur-xs"
              >
                <motion.div
                  key="holiday-greeting-card"
                  initial={{ opacity: 0, scale: 0.9, y: 16 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.94, y: 10 }}
                  transition={{ duration: 0.28, ease: PRECISION_EASE }}
                  className="relative w-full max-w-md overflow-hidden rounded-2xl border border-[#DCE5EC] bg-white shadow-[0_28px_70px_-20px_rgba(4,20,38,0.5)]"
                >
                  {/* Festive Banner Header */}
                  <div
                    className={`relative overflow-hidden bg-gradient-to-br ${greetingHoliday.definition.accentGradient} px-6 pt-7 pb-6 text-center text-white`}
                  >
                    {SPARKLE_POSITIONS.map((dot, idx) => (
                      <motion.span
                        key={idx}
                        initial={{ opacity: 0, scale: 0.4 }}
                        animate={{
                          opacity: [0.25, 0.95, 0.25],
                          scale: [0.7, 1.25, 0.7],
                          y: [0, -6, 0],
                        }}
                        transition={{
                          duration: 2.6,
                          repeat: Infinity,
                          delay: dot.delay,
                          ease: 'easeInOut',
                        }}
                        style={{ left: dot.left, top: dot.top }}
                        className="pointer-events-none absolute h-2 w-2 rounded-full bg-[#E5C17B]"
                        aria-hidden="true"
                      />
                    ))}

                    <button
                      type="button"
                      onClick={() => setGreetingHoliday(null)}
                      aria-label="Fermer les vœux"
                      className="absolute right-3.5 top-3.5 rounded-lg p-1.5 text-white/75 transition-colors hover:bg-white/15 hover:text-white cursor-pointer"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>

                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-[#E5C17B]/50 backdrop-blur-xs">
                      <Sparkles className="h-7 w-7 text-[#E5C17B]" aria-hidden="true" />
                    </div>

                    <p className="mt-3 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#E5C17B]">
                      {greetingHoliday.definition.greetingSubtitle}
                      {greetingHoliday.dayLabel ? ` · ${greetingHoliday.dayLabel}` : ''}
                    </p>
                    <h2
                      id="holiday-greeting-title"
                      className="mt-1.5 font-display text-2xl font-extrabold tracking-tight text-white"
                    >
                      {greetingHoliday.definition.greetingTitle}
                    </h2>
                  </div>

                  {/* Body */}
                  <div className="px-6 py-5 text-center">
                    <p className="text-sm leading-relaxed text-[#334E68]">
                      {greetingHoliday.definition.greetingMessage}
                    </p>

                    {holiday?.definition.id === greetingHoliday.definition.id && (
                      <p className="mt-4 rounded-lg border border-amber-200/80 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900">
                        Le laboratoire est fermé aujourd’hui pour ce jour férié. {detailLabel.split('·').slice(-1)[0]?.trim()}
                      </p>
                    )}

                    <p className="mt-4 font-display text-xs font-bold tracking-wide text-[#082A4E]">
                      — L’équipe Dekhil Dental Lab, Hammam-Sousse
                    </p>

                    <button
                      type="button"
                      onClick={() => setGreetingHoliday(null)}
                      className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#082A4E] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0F3B69] cursor-pointer"
                    >
                      <span>Merci et à bientôt</span>
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )
      : null;

  if (variant === 'drawer') {
    return (
      <>
        <button
          type="button"
          onClick={() => {
            if (holiday) setGreetingHoliday(holiday);
          }}
          className={`flex w-full items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-left transition-colors ${
            holiday
              ? 'border-amber-200 bg-amber-50/90 hover:bg-amber-50 cursor-pointer'
              : 'border-[#DCE5EC] bg-[#F4F7F9] cursor-default'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={`relative flex h-8 w-8 shrink-0 items-center justify-center rounded-md border bg-white ${
                holiday ? 'border-amber-200 text-amber-700' : 'border-[#DCE5EC] text-[#082A4E]'
              }`}
            >
              {holiday ? (
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Clock className="h-4 w-4" aria-hidden="true" />
              )}
              <span
                className={`absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-white ${
                  holiday ? 'bg-amber-500' : isOpen ? 'bg-emerald-500' : 'bg-rose-500'
                }`}
                aria-hidden="true"
              />
            </span>
            <div className="min-w-0 leading-tight">
              <p className="text-xs font-bold text-[#082A4E]">
                {holiday
                  ? `Férié · ${holiday.definition.label}`
                  : isOpen
                    ? 'Ouvert maintenant'
                    : 'Fermé actuellement'}
              </p>
              <p className="text-[11px] text-[#4A5D70]">
                {holiday ? 'Touchez pour lire nos vœux' : 'Lun–Ven · 08h00 – 18h00'}
              </p>
            </div>
          </div>
          <span className="shrink-0 font-mono text-[11px] font-medium tabular-nums text-[#66798C]">
            {timeLabel}
          </span>
        </button>
        {greetingModal}
      </>
    );
  }

  const handleHeaderButtonClick = () => {
    if (holiday) {
      setOpen(false);
      setGreetingHoliday(holiday);
      return;
    }
    setOpen((prev) => !prev);
  };

  return (
    <div
      ref={containerRef}
      className="relative shrink-0"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <motion.button
        type="button"
        whileHover={{ y: -1 }}
        whileTap={{ scale: 0.96 }}
        onClick={handleHeaderButtonClick}
        aria-expanded={holiday ? Boolean(greetingHoliday) : open}
        aria-label={
          holiday
            ? `Jour férié : ${holiday.definition.label}. Cliquez pour découvrir nos vœux.`
            : `Horaires : lundi à vendredi de 8h à 18h — actuellement ${
                isOpen ? 'ouvert' : 'fermé'
              } (${detailLabel})`
        }
        title={
          holiday
            ? `${holiday.definition.greetingTitle} — Cliquez pour lire nos vœux`
            : `${isOpen ? 'Ouvert' : 'Fermé'} · Lun–Ven 08h–18h`
        }
        className={`relative inline-flex h-[38px] items-center gap-1.5 rounded-lg border px-2.5 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3BB0B5] focus-visible:ring-offset-2 ${
          holiday
            ? 'border-amber-300 bg-amber-50/90 text-amber-950 hover:bg-amber-100/90'
            : isOpen
              ? 'border-emerald-200/90 bg-emerald-50/75 text-emerald-900 hover:bg-emerald-50'
              : 'border-rose-200/90 bg-rose-50/75 text-rose-900 hover:bg-rose-50'
        }`}
      >
        <span className="relative flex items-center justify-center">
          {holiday ? (
            <Sparkles className="h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
          ) : (
            <Clock
              className={`h-4 w-4 shrink-0 ${isOpen ? 'text-emerald-700' : 'text-rose-600'}`}
              aria-hidden="true"
            />
          )}
          <span
            className="absolute -right-1 -top-1 flex h-2 w-2 items-center justify-center"
            aria-hidden="true"
          >
            {(isOpen || holiday) && (
              <span
                className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${
                  holiday ? 'bg-amber-400' : 'bg-emerald-400'
                }`}
              />
            )}
            <span
              className={`relative inline-flex h-2 w-2 rounded-full ring-1 ring-white ${
                holiday ? 'bg-amber-500' : isOpen ? 'bg-emerald-500' : 'bg-rose-500'
              }`}
            />
          </span>
        </span>
        <span className="hidden xl:inline text-xs font-semibold whitespace-nowrap">
          {holiday ? 'Férié' : isOpen ? 'Ouvert' : 'Fermé'}
        </span>
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            key="hours-popover"
            role="status"
            initial={{ opacity: 0, y: 6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.18, ease: PRECISION_EASE }}
            className="absolute right-0 top-full z-50 mt-2 w-72 overflow-hidden rounded-xl border border-[#DCE5EC] bg-white/98 p-4 shadow-[0_18px_42px_-16px_rgba(8,42,78,0.28)] backdrop-blur-xl"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#082A4E]">
                <span
                  className={`h-2 w-2 rounded-full ${
                    holiday ? 'bg-amber-500' : isOpen ? 'bg-emerald-500' : 'bg-rose-500'
                  }`}
                  aria-hidden="true"
                />
                <span>
                  {holiday
                    ? `Jour férié · ${holiday.definition.label}`
                    : isOpen
                      ? 'Ouvert maintenant'
                      : 'Fermé actuellement'}
                </span>
              </span>
              <span className="font-mono text-[11px] font-medium tabular-nums text-[#66798C]">
                {timeLabel}
              </span>
            </div>

            <p className="mt-1 text-[11px] font-medium text-[#1F8286]">{detailLabel}</p>

            {holiday && (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  setGreetingHoliday(holiday);
                }}
                className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-lg bg-amber-50 border border-amber-200 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 transition-colors cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                <span>{holiday.definition.greetingTitle}</span>
              </button>
            )}

            <div className="mt-3 space-y-1.5 border-t border-[#EBF1F5] pt-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#4A5D70]">Lundi – Vendredi</span>
                <span className="font-mono font-semibold tabular-nums text-[#082A4E]">
                  08h00 – 18h00
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#4A5D70]">Samedi – Dimanche</span>
                <span className="font-medium text-rose-600">Fermé</span>
              </div>
            </div>

            <div className="mt-3 border-t border-[#EBF1F5] pt-3">
              <p className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#66798C]">
                <CalendarDays className="h-3 w-3 text-[#1F8286]" aria-hidden="true" />
                <span>Jours fériés</span>
              </p>
              <ul className="mt-1.5 space-y-1 text-[11px]">
                {HOLIDAY_LIST.map((item) => {
                  const isToday = holiday?.definition.id === item.id;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setOpen(false);
                          setGreetingHoliday({
                            definition: item,
                            dayLabel: isToday ? holiday?.dayLabel : undefined,
                          });
                        }}
                        className={`flex w-full items-center justify-between gap-2 rounded-md px-2 py-1 text-left transition-colors cursor-pointer ${
                          isToday
                            ? 'bg-amber-50 font-semibold text-amber-950 hover:bg-amber-100'
                            : 'text-[#4A5D70] hover:bg-[#F2FBFB] hover:text-[#082A4E]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-1.5 truncate">
                          {isToday && (
                            <Sparkles className="h-3 w-3 shrink-0 text-amber-600" aria-hidden="true" />
                          )}
                          <span className="truncate">{item.label}</span>
                        </span>
                        <span className="shrink-0 font-mono text-[10px] font-medium text-[#1F8286]">
                          {item.scheduleLabel}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            <p className="mt-2.5 text-[10px] text-[#8EA0B2]">Heure locale · Tunisie (UTC+1)</p>
          </motion.div>
        )}
      </AnimatePresence>

      {greetingModal}
    </div>
  );
}
