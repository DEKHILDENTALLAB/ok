import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Clock } from 'lucide-react';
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

interface LabHoursStatus {
  isOpen: boolean;
  timeLabel: string;
  detailLabel: string;
}

function getLabHoursStatus(now: Date = new Date()): LabHoursStatus {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: TUNIS_TIMEZONE,
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(now);

    const weekdayStr = parts.find((p) => p.type === 'weekday')?.value ?? 'Mon';
    const hourStr = parts.find((p) => p.type === 'hour')?.value ?? '08';
    const minuteStr = parts.find((p) => p.type === 'minute')?.value ?? '00';

    const dayIndex = WEEKDAY_INDEX[weekdayStr] ?? 1;
    const hour = Number.parseInt(hourStr, 10) % 24;
    const minute = Number.parseInt(minuteStr, 10);
    const timeLabel = `${String(hour).padStart(2, '0')}h${String(minute).padStart(2, '0')}`;

    const isWeekday = dayIndex >= 1 && dayIndex <= 5;
    const isOpen = isWeekday && hour >= OPEN_HOUR && hour < CLOSE_HOUR;

    let detailLabel: string;
    if (isOpen) {
      detailLabel = `Ferme à ${CLOSE_HOUR}h00`;
    } else if (isWeekday && hour < OPEN_HOUR) {
      detailLabel = `Ouvre aujourd’hui à 0${OPEN_HOUR}h00`;
    } else if (dayIndex === 5 && hour >= CLOSE_HOUR) {
      detailLabel = `Ouvre lundi à 0${OPEN_HOUR}h00`;
    } else if (dayIndex === 6 || dayIndex === 0) {
      detailLabel = `Ouvre lundi à 0${OPEN_HOUR}h00`;
    } else {
      detailLabel = `Ouvre demain à 0${OPEN_HOUR}h00`;
    }

    return { isOpen, timeLabel, detailLabel };
  } catch {
    const dayIndex = now.getDay();
    const hour = now.getHours();
    const minute = now.getMinutes();
    const isWeekday = dayIndex >= 1 && dayIndex <= 5;
    const isOpen = isWeekday && hour >= OPEN_HOUR && hour < CLOSE_HOUR;
    return {
      isOpen,
      timeLabel: `${String(hour).padStart(2, '0')}h${String(minute).padStart(2, '0')}`,
      detailLabel: isOpen ? `Ferme à ${CLOSE_HOUR}h00` : `Lun–Ven · 0${OPEN_HOUR}h–${CLOSE_HOUR}h`,
    };
  }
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

export function OpeningHoursBadge({ variant = 'header' }: OpeningHoursBadgeProps) {
  const { isOpen, timeLabel, detailLabel } = useLabHoursStatus();
  const [open, setOpen] = useState(false);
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

  if (variant === 'drawer') {
    return (
      <div className="flex items-center justify-between gap-3 rounded-lg border border-[#DCE5EC] bg-[#F4F7F9] px-3.5 py-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-white border border-[#DCE5EC] text-[#082A4E]">
            <Clock className="h-4 w-4" aria-hidden="true" />
            <span
              className={`absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-white ${
                isOpen ? 'bg-emerald-500' : 'bg-rose-500'
              }`}
              aria-hidden="true"
            />
          </span>
          <div className="min-w-0 leading-tight">
            <p className="text-xs font-bold text-[#082A4E]">
              {isOpen ? 'Ouvert maintenant' : 'Fermé actuellement'}
            </p>
            <p className="text-[11px] text-[#4A5D70]">Lun–Ven · 08h00 – 18h00</p>
          </div>
        </div>
        <span className="shrink-0 font-mono text-[11px] font-medium tabular-nums text-[#66798C]">
          {timeLabel}
        </span>
      </div>
    );
  }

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
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={`Horaires : lundi à vendredi de 8h à 18h — actuellement ${
          isOpen ? 'ouvert' : 'fermé'
        } (${detailLabel})`}
        title={`${isOpen ? 'Ouvert' : 'Fermé'} · Lun–Ven 08h–18h`}
        className={`relative inline-flex h-[38px] items-center gap-1.5 rounded-lg border px-2.5 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3BB0B5] focus-visible:ring-offset-2 ${
          isOpen
            ? 'border-emerald-200/90 bg-emerald-50/75 text-emerald-900 hover:bg-emerald-50'
            : 'border-rose-200/90 bg-rose-50/75 text-rose-900 hover:bg-rose-50'
        }`}
      >
        <span className="relative flex items-center justify-center">
          <Clock
            className={`h-4 w-4 shrink-0 ${isOpen ? 'text-emerald-700' : 'text-rose-600'}`}
            aria-hidden="true"
          />
          <span
            className={`absolute -right-1 -top-1 flex h-2 w-2 items-center justify-center`}
            aria-hidden="true"
          >
            {isOpen && (
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            )}
            <span
              className={`relative inline-flex h-2 w-2 rounded-full ring-1 ring-white ${
                isOpen ? 'bg-emerald-500' : 'bg-rose-500'
              }`}
            />
          </span>
        </span>
        <span className="hidden xl:inline text-xs font-semibold whitespace-nowrap">
          {isOpen ? 'Ouvert' : 'Fermé'}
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
            className="absolute right-0 top-full z-50 mt-2 w-64 overflow-hidden rounded-xl border border-[#DCE5EC] bg-white/98 p-4 shadow-[0_18px_42px_-16px_rgba(8,42,78,0.28)] backdrop-blur-xl"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#082A4E]">
                <span
                  className={`h-2 w-2 rounded-full ${isOpen ? 'bg-emerald-500' : 'bg-rose-500'}`}
                  aria-hidden="true"
                />
                <span>{isOpen ? 'Ouvert maintenant' : 'Fermé actuellement'}</span>
              </span>
              <span className="font-mono text-[11px] font-medium tabular-nums text-[#66798C]">
                {timeLabel}
              </span>
            </div>

            <p className="mt-1 text-[11px] font-medium text-[#1F8286]">{detailLabel}</p>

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

            <p className="mt-2.5 text-[10px] text-[#8EA0B2]">Heure locale · Tunisie (UTC+1)</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
