import { ClipboardCheck, Mail, MapPin, Phone } from 'lucide-react';
import {
  getFdiChartRows,
  SLIP_LAB_COORDS,
  buildOrderSlipWorkLines,
  type OrderSlipData,
} from '../utils/orderSlip';
import {
  computeBridgeGroups,
  formatBridgeSpan,
  getAdjacentSelectedPairs,
  pruneBridgeLinks,
} from '../utils/dentalSelection';

interface OrderSlipCardProps {
  data: OrderSlipData;
  /** When true, styles the card strictly at 11 cm × 15 cm for physical printing */
  forPrint?: boolean;
  className?: string;
}

interface SlipToothCoord {
  num: string;
  x: number;
  y: number;
  rot: number;
  lx: number;
  ly: number;
  kind: 'incisor' | 'canine' | 'premolar' | 'molar';
}

const ARCH_CX = 110;
const ARCH_MID_Y = 132;

const ADULT_UPPER_COORDS: Array<{
  rIdx: number;
  lIdx: number;
  dx: number;
  dy: number;
  rot: number;
  ldx: number;
  ldy: number;
  kind: SlipToothCoord['kind'];
}> = [
  { rIdx: 7, lIdx: 0, dx: -10, dy: -106, rot: -5, ldx: -9, ldy: -83, kind: 'incisor' }, // 11 / 21
  { rIdx: 6, lIdx: 1, dx: -29, dy: -100, rot: -18, ldx: -26, ldy: -77, kind: 'incisor' }, // 12 / 22
  { rIdx: 5, lIdx: 2, dx: -47, dy: -88, rot: -35, ldx: -39, ldy: -67, kind: 'canine' }, // 13 / 23
  { rIdx: 4, lIdx: 3, dx: -62, dy: -73, rot: -52, ldx: -47, ldy: -55, kind: 'premolar' }, // 14 / 24
  { rIdx: 3, lIdx: 4, dx: -73, dy: -57, rot: -66, ldx: -53, ldy: -42, kind: 'premolar' }, // 15 / 25
  { rIdx: 2, lIdx: 5, dx: -81, dy: -41, rot: -77, ldx: -56, ldy: -30, kind: 'molar' }, // 16 / 26
  { rIdx: 1, lIdx: 6, dx: -85, dy: -25, rot: -84, ldx: -58, ldy: -18, kind: 'molar' }, // 17 / 27
  { rIdx: 0, lIdx: 7, dx: -87, dy: -10, rot: -89, ldx: -59, ldy: -7, kind: 'molar' }, // 18 / 28
];

const PRIMARY_UPPER_COORDS: Array<{
  rIdx: number;
  lIdx: number;
  dx: number;
  dy: number;
  rot: number;
  ldx: number;
  ldy: number;
  kind: SlipToothCoord['kind'];
}> = [
  { rIdx: 4, lIdx: 0, dx: -13, dy: -98, rot: -8, ldx: -12, ldy: -73, kind: 'incisor' }, // 51 / 61
  { rIdx: 3, lIdx: 1, dx: -36, dy: -88, rot: -26, ldx: -31, ldy: -64, kind: 'incisor' }, // 52 / 62
  { rIdx: 2, lIdx: 2, dx: -56, dy: -71, rot: -44, ldx: -42, ldy: -51, kind: 'canine' }, // 53 / 63
  { rIdx: 1, lIdx: 3, dx: -71, dy: -49, rot: -64, ldx: -49, ldy: -35, kind: 'molar' }, // 54 / 64
  { rIdx: 0, lIdx: 4, dx: -80, dy: -24, rot: -80, ldx: -55, ldy: -17, kind: 'molar' }, // 55 / 65
];

function buildSlipTeeth(
  upperRight: string[],
  upperLeft: string[],
  lowerRight: string[],
  lowerLeft: string[],
  isPrimary: boolean
): { upper: SlipToothCoord[]; lower: SlipToothCoord[] } {
  const layout = isPrimary ? PRIMARY_UPPER_COORDS : ADULT_UPPER_COORDS;
  const upper: SlipToothCoord[] = [];
  const lower: SlipToothCoord[] = [];

  for (const slot of layout) {
    upper.push({
      num: upperRight[slot.rIdx],
      x: ARCH_CX + slot.dx,
      y: ARCH_MID_Y + slot.dy,
      rot: slot.rot,
      lx: ARCH_CX + slot.ldx,
      ly: ARCH_MID_Y + slot.ldy,
      kind: slot.kind,
    });
    upper.push({
      num: upperLeft[slot.lIdx],
      x: ARCH_CX - slot.dx,
      y: ARCH_MID_Y + slot.dy,
      rot: -slot.rot,
      lx: ARCH_CX - slot.ldx,
      ly: ARCH_MID_Y + slot.ldy,
      kind: slot.kind,
    });

    lower.push({
      num: lowerRight[slot.rIdx],
      x: ARCH_CX + slot.dx,
      y: ARCH_MID_Y - slot.dy,
      rot: 180 - slot.rot,
      lx: ARCH_CX + slot.ldx,
      ly: ARCH_MID_Y - slot.ldy,
      kind: slot.kind,
    });
    lower.push({
      num: lowerLeft[slot.lIdx],
      x: ARCH_CX - slot.dx,
      y: ARCH_MID_Y - slot.dy,
      rot: 180 + slot.rot,
      lx: ARCH_CX - slot.ldx,
      ly: ARCH_MID_Y - slot.ldy,
      kind: slot.kind,
    });
  }

  return { upper, lower };
}

function ToothGlyph({
  kind,
  selected,
}: {
  kind: SlipToothCoord['kind'];
  selected: boolean;
}) {
  const fill = selected ? '#082a4e' : '#ffffff';
  const stroke = selected ? '#00a6c7' : '#1e3a5f';
  const groove = selected ? '#7ee4f2' : '#4a6580';
  const sw = selected ? 1.5 : 1.05;

  if (kind === 'incisor') {
    return (
      <g>
        <path
          d="M-7.5,-3 C-7.5,-6.8 -4.2,-7.8 0,-7.8 C4.2,-7.8 7.5,-6.8 7.5,-3 C7.5,1.2 5.4,6 2.8,6.8 C1,7.3 -1,7.3 -2.8,6.8 C-5.4,6 -7.5,1.2 -7.5,-3 Z"
          fill={fill}
          stroke={stroke}
          strokeWidth={sw}
        />
        <path d="M-4.2,-2.2 Q0,-3.6 4.2,-2.2" fill="none" stroke={groove} strokeWidth="0.7" strokeLinecap="round" />
      </g>
    );
  }
  if (kind === 'canine') {
    return (
      <g>
        <path
          d="M0,-8 C3.8,-7.5 6.8,-3.5 6.8,0.8 C6.8,4.8 4,7.2 0,7.4 C-4,7.2 -6.8,4.8 -6.8,0.8 C-6.8,-3.5 -3.8,-7.5 0,-8 Z"
          fill={fill}
          stroke={stroke}
          strokeWidth={sw}
        />
        <path d="M0,-4 L0,3.8 M-3.2,-0.5 Q0,-2 3.2,-0.5" fill="none" stroke={groove} strokeWidth="0.7" strokeLinecap="round" />
      </g>
    );
  }
  if (kind === 'premolar') {
    return (
      <g>
        <path
          d="M-7.4,-2 C-7.4,-6 -4.2,-7.8 0,-7.8 C4.2,-7.8 7.4,-6 7.4,-2 V2.2 C7.4,6 4.2,7.8 0,7.8 C-4.2,7.8 -7.4,6 -7.4,2.2 Z"
          fill={fill}
          stroke={stroke}
          strokeWidth={sw}
        />
        <path d="M-3.8,0 H3.8 M-2.2,-1.8 L-1.2,0 L-2.2,1.8 M2.2,-1.8 L1.2,0 L2.2,1.8" fill="none" stroke={groove} strokeWidth="0.7" strokeLinecap="round" />
      </g>
    );
  }
  return (
    <g>
      <path
        d="M-8,-2.8 C-8,-6.8 -4.8,-8.4 -1.8,-7.8 C0,-7.4 0,-7.4 1.8,-7.8 C4.8,-8.4 8,-6.8 8,-2.8 V3 C8,6.8 4.8,8.4 1.8,7.8 C0,7.4 0,7.4 -1.8,7.8 C-4.8,8.4 -8,6.8 -8,3 Z"
        fill={fill}
        stroke={stroke}
        strokeWidth={sw}
      />
      <path d="M-4.6,0 H4.6 M0,-4.4 V4.4 M-2.8,-3 L-1.6,0 M2.8,3 L1.6,0" fill="none" stroke={groove} strokeWidth="0.7" strokeLinecap="round" />
    </g>
  );
}

/** Stylized dental implant accent matching the reference slip header */
function ImplantAccent() {
  return (
    <svg
      viewBox="0 0 64 88"
      className="h-14 w-10 shrink-0 select-none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="ddlCrownGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="65%" stopColor="#e5f1f6" />
          <stop offset="100%" stopColor="#bfd5e0" />
        </linearGradient>
        <linearGradient id="ddlScrewGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#52697d" />
          <stop offset="35%" stopColor="#dbe6ee" />
          <stop offset="70%" stopColor="#6c8599" />
          <stop offset="100%" stopColor="#354d61" />
        </linearGradient>
      </defs>
      {/* Back teal swirl */}
      <path
        d="M8,52 C2,42 16,32 36,34 C54,36 60,48 52,58"
        fill="none"
        stroke="#00a6c7"
        strokeWidth="3.2"
        strokeLinecap="round"
        opacity="0.45"
      />
      {/* Screw body */}
      <path
        d="M23,36 L41,36 L38,76 C37.5,80 34.5,83 32,83 C29.5,83 26.5,80 26,76 Z"
        fill="url(#ddlScrewGrad)"
        stroke="#354d61"
        strokeWidth="0.9"
      />
      {/* Threads */}
      {[42, 48, 54, 60, 66, 72].map((y) => (
        <path
          key={y}
          d={`M22,${y} Q32,${y + 2.6} 42,${y - 1}`}
          fill="none"
          stroke="#274055"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      ))}
      {/* Crown */}
      <path
        d="M15,21 C12,11 19,4 26,6 C29,7 31,8.5 32,8.5 C33,8.5 35,7 38,6 C45,4 52,11 49,21 C47,29 44,35 41,37 L23,37 C20,35 17,29 15,21 Z"
        fill="url(#ddlCrownGrad)"
        stroke="#7da0b5"
        strokeWidth="1.1"
      />
      <path d="M24,14 C27,16 30,17 32,17 C34,17 37,16 40,14" fill="none" stroke="#9db9c9" strokeWidth="1" strokeLinecap="round" />
      {/* Front teal ring arc */}
      <path
        d="M52,58 C42,68 18,64 10,54"
        fill="none"
        stroke="#00a6c7"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** 3 shade guide tabs visual matching the reference TEINTE card */
function ShadeTabsAccent() {
  return (
    <svg viewBox="0 0 66 56" className="h-11 w-12 shrink-0 select-none" aria-hidden="true">
      {[
        { x: 3, y: 12, fill: '#fbf7eb', stroke: '#d6ccb4', shade: '#e9e0c8' },
        { x: 23, y: 9, fill: '#f3e3c6', stroke: '#c7b089', shade: '#dec69e' },
        { x: 43, y: 6, fill: '#e6c596', stroke: '#b38e5e', shade: '#cca46e' },
      ].map((tab, i) => (
        <g key={i}>
          {/* Metal holder */}
          <rect
            x={tab.x + 3.5}
            y={tab.y + 27}
            width="11"
            height="18"
            rx="1.5"
            fill="#8ea3b0"
            stroke="#596e7d"
            strokeWidth="0.7"
          />
          <rect x={tab.x + 6} y={tab.y + 27} width="3" height="17" fill="#c7d6df" opacity="0.7" />
          {/* Shade tooth */}
          <path
            d={`M${tab.x + 2},${tab.y + 7} C${tab.x + 2},${tab.y + 1.5} ${tab.x + 6},${tab.y} ${tab.x + 9},${tab.y} C${tab.x + 12},${tab.y} ${tab.x + 16},${tab.y + 1.5} ${tab.x + 16},${tab.y + 7} L${tab.x + 15},${tab.y + 24} C${tab.x + 14.5},${tab.y + 27.5} ${tab.x + 12},${tab.y + 28.5} ${tab.x + 9},${tab.y + 28.5} C${tab.x + 6},${tab.y + 28.5} ${tab.x + 3.5},${tab.y + 27.5} ${tab.x + 3},${tab.y + 24} Z`}
            fill={tab.fill}
            stroke={tab.stroke}
            strokeWidth="0.9"
          />
          <path
            d={`M${tab.x + 4},${tab.y + 20} Q${tab.x + 9},${tab.y + 24} ${tab.x + 14},${tab.y + 20} L${tab.x + 13.5},${tab.y + 24} Q${tab.x + 9},${tab.y + 27} ${tab.x + 4.5},${tab.y + 24} Z`}
            fill={tab.shade}
            opacity="0.75"
          />
        </g>
      ))}
    </svg>
  );
}

/** Cute tooth icon watermark bottom-right of NATURE DES TRAVAUX */
function HappyToothMark() {
  return (
    <svg viewBox="0 0 40 42" className="h-8 w-8 shrink-0 select-none" aria-hidden="true">
      <path
        d="M8,16 C5,9 10,3 16,4.5 C18.5,5.2 19.5,6.8 20,6.8 C20.5,6.8 21.5,5.2 24,4.5 C30,3 35,9 32,16 C29.5,22 29,34 25.5,37 C23.5,38.5 22,33 20,28.5 C18,33 16.5,38.5 14.5,37 C11,34 10.5,22 8,16 Z"
        fill="#ffffff"
        stroke="#082a4e"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <circle cx="15" cy="14" r="1.4" fill="#082a4e" />
      <circle cx="25" cy="14" r="1.4" fill="#082a4e" />
      <path
        d="M14.5,19 Q20,24 25.5,19"
        fill="none"
        stroke="#082a4e"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function OrderSlipCard({ data, forPrint = false, className = '' }: OrderSlipCardProps) {
  const fdi = getFdiChartRows(data.selectedTeeth);
  const selectedSet = new Set(data.selectedTeeth);
  const { upper, lower } = buildSlipTeeth(
    fdi.upperRight,
    fdi.upperLeft,
    fdi.lowerRight,
    fdi.lowerLeft,
    fdi.isPrimary
  );
  const workLines = buildOrderSlipWorkLines(data);
  const minLines = 5;
  const activeBridgeLinks = data.bridgeLinks
    ? pruneBridgeLinks(data.bridgeLinks, data.selectedTeeth)
    : [];
  const bridgeLinkSet = new Set(activeBridgeLinks);
  const bridgeGroups = computeBridgeGroups(data.selectedTeeth, activeBridgeLinks);
  const coordByNum = new Map<string, SlipToothCoord>(
    [...upper, ...lower].map((t) => [t.num, t])
  );
  const connectedPairs = getAdjacentSelectedPairs(
    data.selectedTeeth,
    fdi.isPrimary ? 'temporaire' : 'adulte'
  ).filter((pair) => bridgeLinkSet.has(pair.key));

  return (
    <article
      aria-label={`Bon de commande ${data.orderNumber} — Dekhil Dental Lab`}
      data-testid={forPrint ? 'order-slip-print' : 'order-slip-card'}
      style={
        forPrint
          ? {
              width: '10.6cm',
              height: '14.6cm',
              maxWidth: '10.6cm',
              maxHeight: '14.6cm',
              boxSizing: 'border-box',
              WebkitPrintColorAdjust: 'exact',
              printColorAdjust: 'exact',
            }
          : {
              WebkitPrintColorAdjust: 'exact',
              printColorAdjust: 'exact',
            }
      }
      className={`relative flex scroll-mt-24 flex-col overflow-hidden bg-white text-[#082a4e] ${
        forPrint
          ? 'rounded-none border-0 shadow-none'
          : 'mx-auto w-full max-w-[460px] rounded-xl border border-[#b8d8e6] shadow-[0_10px_30px_rgba(8,42,78,0.12)]'
      } ${className}`}
    >
      {/* Subtle aqua-to-white top wave background */}
      <div
        className={`relative overflow-hidden bg-gradient-to-br from-[#e7f8fc] via-[#f7fdff] to-[#d9f3fa] ${
          forPrint ? 'px-2.5 pt-2 pb-1.5' : 'px-3 pt-2.5 pb-2'
        }`}
      >
        {/* Decorative top wave ribbon */}
        <svg
          viewBox="0 0 420 52"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-x-0 top-0 h-11 w-full opacity-90"
          aria-hidden="true"
        >
          <path
            d="M0,0 L420,0 L420,26 C350,4 275,38 205,18 C135,0 65,42 0,14 Z"
            fill="#00a6c7"
            opacity="0.16"
          />
          <path
            d="M0,0 L110,0 C75,18 35,28 0,36 Z"
            fill="#00a6c7"
            opacity="0.24"
          />
          <path
            d="M210,0 L265,0 C252,18 225,28 195,22 Z"
            fill="#082a4e"
            opacity="0.08"
          />
        </svg>

        {/* Decorative sweeping curve beneath logo */}
        <svg
          viewBox="0 0 420 26"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-5 w-full"
          aria-hidden="true"
        >
          <path
            d="M0,18 C90,26 165,4 250,15 C325,24 375,12 420,4 L420,26 L0,26 Z"
            fill="#00a6c7"
            opacity="0.18"
          />
          <path
            d="M0,21 C85,27 160,12 245,19 C320,25 375,18 420,11 L420,26 L0,26 Z"
            fill="#082a4e"
            opacity="0.12"
          />
        </svg>

        <div className="relative z-10 flex items-stretch gap-2">
          {/* Left: Official Logo + Brand Lockup + Lab Coordinates */}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <img
                src={SLIP_LAB_COORDS.logoUrl}
                alt="Dekhil Dental Lab"
                className={`${forPrint ? 'h-9 w-9' : 'h-11 w-11'} shrink-0 object-contain`}
              />
              <div className="border-l-2 border-[#082a4e] pl-1.5 leading-none">
                <p className="font-display text-[17px] font-extrabold tracking-tight text-[#082a4e]">
                  DEKHIL
                </p>
                <p className="font-display text-[14px] font-extrabold tracking-tight text-[#00a6c7]">
                  DENTAL
                </p>
                <p className="mt-0.5 flex items-center gap-1 text-[9px] font-extrabold tracking-[0.22em] text-[#082a4e]">
                  <span className="inline-block h-[1.5px] w-3 bg-[#00a6c7]" aria-hidden="true" />
                  LAB
                  <span className="inline-block h-[1.5px] w-3 bg-[#00a6c7]" aria-hidden="true" />
                </p>
              </div>
            </div>

            <div className="mt-1.5 space-y-0.5 text-[9.5px] font-semibold leading-[1.25] text-[#082a4e]">
              <p className="flex items-start gap-1">
                <MapPin className="mt-[1px] h-2.5 w-2.5 shrink-0 text-[#082a4e]" aria-hidden="true" />
                <span>
                  {SLIP_LAB_COORDS.addressLine1}
                  <br />
                  {SLIP_LAB_COORDS.addressLine2}
                </span>
              </p>
              <p className="flex items-center gap-1">
                <Phone className="h-2.5 w-2.5 shrink-0 text-[#082a4e]" aria-hidden="true" />
                <span className="font-mono tabular-nums">Tél : {SLIP_LAB_COORDS.phone}</span>
              </p>
              <p className="flex items-center gap-1">
                <Mail className="h-2.5 w-2.5 shrink-0 text-[#082a4e]" aria-hidden="true" />
                <span className="truncate">{SLIP_LAB_COORDS.email}</span>
              </p>
            </div>
          </div>

          {/* Middle visual implant graphic */}
          <div className={forPrint ? 'hidden' : 'hidden items-center justify-center sm:flex'}>
            <ImplantAccent />
          </div>

          {/* Top-right: Praticien Box */}
          <div className="relative flex w-[39%] min-w-[132px] shrink-0 flex-col pt-2.5">
            <div className="absolute top-0 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#082a4e] px-3.5 py-0.5 text-[10.5px] font-bold tracking-wide text-white shadow-xs">
              Praticien
            </div>
            <div className="flex flex-1 flex-col justify-between rounded-xl border-[1.5px] border-[#082a4e] bg-white/95 px-2 pt-3 pb-1.5 shadow-2xs">
              <div className="min-h-[42px] text-[9.5px] leading-[1.3]">
                <p className="font-bold text-[#082a4e] break-words">
                  {data.doctorName || '—'}
                </p>
                {data.clinicName && (
                  <p className="text-[8.5px] text-[#334e68] break-words">
                    {data.clinicName}
                  </p>
                )}
                <p className="mt-0.5 font-mono text-[8.5px] tabular-nums text-[#334e68]">
                  {data.phone}
                </p>
                {data.email && (
                  <p className="truncate text-[8px] text-[#4a6580]">{data.email}</p>
                )}
              </div>
              <div className="mt-1 border-t-[1.5px] border-[#00a6c7] pt-1 text-[9.5px] font-bold text-[#082a4e]">
                Date :{' '}
                <span className="font-mono font-semibold tabular-nums text-[#007a99]">
                  {data.orderDate}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Form Body */}
      <div
        className={`relative flex min-h-0 flex-1 flex-col ${
          forPrint ? 'gap-1.5 px-2.5 pt-1.5 pb-1' : 'gap-2.5 px-3 pt-2 pb-2'
        }`}
      >
        {/* Order Number Pill Bar */}
        <div
          className={`flex items-center gap-2 rounded-full border-[1.5px] border-[#082a4e] bg-white shadow-2xs ${
            forPrint ? 'px-2 py-0.5' : 'px-2.5 py-1'
          }`}
        >
          <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-gradient-to-br from-[#00a6c7] to-[#082a4e] text-white">
            <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <span className="whitespace-nowrap text-[10px] font-bold text-[#082a4e]">
            Numéro de la commande :
          </span>
          <span className="min-w-0 flex-1 truncate border-b border-dotted border-[#082a4e] px-1 font-mono text-[10.5px] font-bold tabular-nums text-[#007a99]">
            {'\u00A0'}
          </span>
        </div>

        {/* Two-column middle section: Patient & Teinte (Left) + Accurate FDI Chart (Right) */}
        <div className={`grid grid-cols-12 items-stretch ${forPrint ? 'gap-1.5' : 'gap-2.5'}`}>
          {/* Left column */}
          <div className={`col-span-5 flex flex-col ${forPrint ? 'gap-1.5' : 'gap-2.5'}`}>
            {/* Informations patient */}
            <div className="relative flex flex-1 flex-col pt-2.5">
              <div className="absolute top-0 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#082a4e] px-2.5 py-0.5 text-[9.5px] font-bold text-white shadow-xs">
                Informations patient
              </div>
              <div
                className={`relative flex flex-1 flex-col justify-between overflow-hidden rounded-xl border-[1.5px] border-[#082a4e] bg-white px-2.5 ${
                  forPrint ? 'pt-3.5 pb-2.5' : 'pt-4 pb-3'
                }`}
              >
                <div className="relative z-10">
                  <p className="text-[10px] font-extrabold text-[#082a4e]">NOM :</p>
                  <p className="mt-1 min-h-[16px] border-b-[1.5px] border-dotted border-[#082a4e] pb-0.5 text-[11px] font-bold text-[#0f2744] break-words">
                    {data.patientName?.trim() || '—'}
                  </p>
                </div>

                {/* Subtle tooth outline watermark bottom-right */}
                <svg
                  viewBox="0 0 40 44"
                  className="pointer-events-none absolute right-1 bottom-2 h-11 w-10 text-[#008eb4]/25"
                  aria-hidden="true"
                >
                  <path
                    d="M8,16 C5,9 10,3 16,4.5 C18.5,5.2 19.5,6.8 20,6.8 C20.5,6.8 21.5,5.2 24,4.5 C30,3 35,9 32,16 C29.5,22 29,34 25.5,38 C23.5,39.5 22,33 20,28.5 C18,33 16.5,39.5 14.5,38 C11,34 10.5,22 8,16 Z"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinejoin="round"
                  />
                </svg>

                {/* Bottom teal wave accent */}
                <svg
                  viewBox="0 0 180 16"
                  preserveAspectRatio="none"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-3 w-full"
                  aria-hidden="true"
                >
                  <path d="M0,16 L80,16 C120,16 145,4 180,0 L180,16 Z" fill="#00a6c7" opacity="0.55" />
                  <path d="M40,16 C100,14 140,8 180,6 L180,16 Z" fill="#082a4e" opacity="0.7" />
                </svg>
              </div>
            </div>

            {/* TEINTE card */}
            <div className="relative flex flex-col justify-center overflow-hidden rounded-xl border-[1.5px] border-[#082a4e] bg-white px-2.5 pt-2.5 pb-3">
              <div className="relative z-10 flex items-end justify-between gap-1">
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-extrabold tracking-wide text-[#082a4e]">
                    TEINTE :
                  </p>
                  <p className="mt-1 min-h-[18px] border-b-[1.5px] border-dotted border-[#082a4e] pb-0.5 font-mono text-[12px] font-bold text-[#007a99]">
                    {data.shadeCode?.trim() || '—'}
                  </p>
                </div>
                <ShadeTabsAccent />
              </div>

              {/* Bottom teal wave accent */}
              <svg
                viewBox="0 0 180 14"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-2.5 w-full"
                aria-hidden="true"
              >
                <path d="M0,14 C55,13 120,4 180,0 L180,14 Z" fill="#00a6c7" opacity="0.55" />
                <path d="M35,14 C95,12 140,7 180,5 L180,14 Z" fill="#082a4e" opacity="0.7" />
              </svg>
            </div>
          </div>

          {/* Right column: Parabolic accurate FDI dental arch chart */}
          <div className="col-span-7 flex flex-col rounded-xl border-[1.5px] border-[#00a6c7] bg-white px-1.5 py-1.5 shadow-2xs">
            <svg
              viewBox="0 0 220 264"
              role="img"
              aria-label={
                data.selectedTeeth.length > 0
                  ? `Schéma dentaire FDI — dents sélectionnées : ${data.selectedTeeth.join(', ')}`
                  : 'Schéma dentaire FDI — aucune dent sélectionnée'
              }
              className={`mx-auto block h-auto w-full ${
                forPrint ? 'max-h-[176px] max-w-[152px]' : 'max-w-[218px]'
              }`}
            >
              {/* Midline horizontal navy divider */}
              <line
                x1="14"
                y1={ARCH_MID_Y}
                x2="206"
                y2={ARCH_MID_Y}
                stroke="#082a4e"
                strokeWidth="1.9"
                strokeLinecap="round"
              />

              {/* HAUT pill badge */}
              <rect x="86" y="96" width="48" height="19" rx="9.5" fill="#d0f0f8" stroke="#85d7e8" strokeWidth="0.9" />
              <text
                x="110"
                y="106"
                textAnchor="middle"
                dominantBaseline="central"
                fontSize="10"
                fontWeight="800"
                fill="#082a4e"
                letterSpacing="0.5"
              >
                HAUT
              </text>

              {/* BAS pill badge */}
              <rect x="86" y="149" width="48" height="19" rx="9.5" fill="#d0f0f8" stroke="#85d7e8" strokeWidth="0.9" />
              <text
                x="110"
                y="159"
                textAnchor="middle"
                dominantBaseline="central"
                fontSize="10"
                fontWeight="800"
                fill="#082a4e"
                letterSpacing="0.5"
              >
                BAS
              </text>

              {/* Primary dentition subtle note */}
              {fdi.isPrimary && (
                <text
                  x="110"
                  y="132"
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize="7"
                  fontWeight="700"
                  fill="#007a99"
                >
                  LACTÉALE
                </text>
              )}

              {/* Bridge connector bars beneath crowns */}
              {connectedPairs.map((pair) => {
                const toothA = coordByNum.get(pair.a);
                const toothB = coordByNum.get(pair.b);
                if (!toothA || !toothB) return null;
                return (
                  <line
                    key={`slip-bridge-${pair.key}`}
                    x1={toothA.x}
                    y1={toothA.y}
                    x2={toothB.x}
                    y2={toothB.y}
                    stroke="#1f8286"
                    strokeWidth="4.2"
                    strokeLinecap="round"
                  />
                );
              })}

              {/* Upper teeth */}
              {upper.map((t) => {
                const selected = selectedSet.has(t.num);
                return (
                  <g key={t.num}>
                    <g transform={`translate(${t.x} ${t.y}) rotate(${t.rot})`}>
                      <ToothGlyph kind={t.kind} selected={selected} />
                    </g>
                    <text
                      x={t.lx}
                      y={t.ly}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={selected ? '8.4' : '7.4'}
                      fontWeight={selected ? '800' : '700'}
                      fontFamily="IBM Plex Mono, monospace"
                      fill={selected ? '#007a99' : '#082a4e'}
                    >
                      {t.num}
                    </text>
                  </g>
                );
              })}

              {/* Lower teeth */}
              {lower.map((t) => {
                const selected = selectedSet.has(t.num);
                return (
                  <g key={t.num}>
                    <g transform={`translate(${t.x} ${t.y}) rotate(${t.rot})`}>
                      <ToothGlyph kind={t.kind} selected={selected} />
                    </g>
                    <text
                      x={t.lx}
                      y={t.ly}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={selected ? '8.4' : '7.4'}
                      fontWeight={selected ? '800' : '700'}
                      fontFamily="IBM Plex Mono, monospace"
                      fill={selected ? '#007a99' : '#082a4e'}
                    >
                      {t.num}
                    </text>
                  </g>
                );
              })}
            </svg>

            <p className="mt-0.5 truncate border-t border-[#e1f1f6] pt-1 text-center font-mono text-[8px] font-semibold text-[#082a4e]">
              {data.selectedTeeth.length > 0
                ? `${data.selectedTeeth.length} dent(s) : ${data.selectedTeeth.join(', ')}`
                : 'Aucune dent sélectionnée'}
              {bridgeGroups.length > 0 && (
                <span className="block text-[#1f8286]">
                  Bridge : {bridgeGroups.map(formatBridgeSpan).join(' / ')}
                </span>
              )}
            </p>
          </div>
        </div>

        {/* Full-width bottom box: NATURE DES TRAVAUX */}
        <div className="relative flex min-h-0 flex-1 flex-col pt-2.5">
          <div className="absolute top-0 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#082a4e] px-5 py-0.5 text-[10.5px] font-extrabold tracking-[0.06em] text-white shadow-xs">
            NATURE DES TRAVAUX
          </div>
          <div
            className={`relative flex min-h-0 flex-1 flex-col justify-between overflow-hidden rounded-xl border-[1.5px] border-[#082a4e] bg-white ${
              forPrint ? 'px-2.5 pt-3.5 pb-1.5' : 'px-3 pt-4 pb-2'
            }`}
          >
            {/* Flanking teal horizontal rules beside header */}
            <div className="pointer-events-none absolute top-2.5 right-3 left-3 flex items-center justify-between" aria-hidden="true">
              <span className="h-[1.5px] w-[18%] bg-[#00a6c7]" />
              <span className="h-[1.5px] w-[18%] bg-[#00a6c7]" />
            </div>

            {/* Dynamic dotted order lines */}
            <div className={`relative z-10 ${forPrint ? 'space-y-0.5' : 'space-y-1'}`}>
              {workLines.map((line, idx) => (
                <p
                  key={`${idx}-${line.slice(0, 12)}`}
                  className={`border-b border-dotted border-[#5e7488] pb-0.5 font-medium text-[#0f2744] break-words ${
                    forPrint ? 'text-[9px] leading-[1.22]' : 'text-[9.5px] leading-[1.3]'
                  }`}
                >
                  {line}
                </p>
              ))}
              {Array.from({ length: Math.max(0, minLines - workLines.length) }).map((_, idx) => (
                <div
                  key={`pad-${idx}`}
                  className={`${forPrint ? 'h-2.5' : 'h-3.5'} border-b border-dotted border-[#94a3b8]`}
                  aria-hidden="true"
                />
              ))}
            </div>

            {/* Delivery Date + happy tooth mark */}
            <div className={`relative z-10 flex items-end justify-between gap-2 ${forPrint ? 'mt-1.5' : 'mt-2'}`}>
              <div className="flex min-w-0 flex-1 items-baseline gap-1.5 pb-0.5">
                <span className="shrink-0 text-[10px] font-extrabold tracking-wide text-[#082a4e]">
                  DATE DE LIVRAISON :
                </span>
                <span className="min-w-[60px] flex-1 border-b-[1.5px] border-dotted border-[#082a4e] px-1 font-mono text-[10px] font-bold text-[#007a99]">
                  {data.deliveryDate?.trim() || '\u00A0'}
                </span>
              </div>
              <HappyToothMark />
            </div>
          </div>
        </div>
      </div>

      {/* Bottom layered navy / white / cyan wave footer */}
      <div className={`relative mt-auto w-full shrink-0 overflow-hidden ${forPrint ? 'h-6' : 'h-9'}`}>
        <svg
          viewBox="0 0 420 50"
          preserveAspectRatio="none"
          className="h-full w-full"
          aria-hidden="true"
        >
          <path d="M0,26 C115,2 250,40 420,10 L420,50 L0,50 Z" fill="#00a6c7" />
          <path d="M0,34 C120,12 260,46 420,18 L420,50 L0,50 Z" fill="#ffffff" />
          <path d="M0,39 C125,20 265,50 420,24 L420,50 L0,50 Z" fill="#082a4e" />
          <path d="M0,45 C140,34 275,54 420,38 L420,50 L0,50 Z" fill="#00a6c7" opacity="0.35" />
        </svg>
        <span className="pointer-events-none absolute right-2.5 bottom-1 font-mono text-[7px] font-semibold tracking-wider text-white/85">
          11 × 15 CM
        </span>
      </div>
    </article>
  );
}
