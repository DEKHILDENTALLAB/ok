import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { LucideIcon } from 'lucide-react';
import {
  Anchor,
  Box,
  Check,
  CircleDot,
  Component,
  Copy,
  Crown,
  Disc,
  Gem,
  Layers,
  Puzzle,
  RotateCcw,
  Shield,
  ShieldCheck,
  Smile,
  Sparkles,
  Waves,
  Wrench,
  X,
} from 'lucide-react';
import {
  CATEGORIES,
  EXTRA_ON_DEMAND_ITEMS,
  type CategoryId,
  type OnDemandWork,
  PRICE_ITEMS,
  type PriceItem,
} from '../data/catalog';
import { PRECISION_EASE } from './MotionPrimitives';
import {
  computeBridgeCalloutGeometry,
  computeBridgeGroups,
  formatBridgeSpan,
  getAdjacentSelectedPairs,
  pruneBridgeLinks,
  resolveToothClick,
  toggleBridgeLink,
  type AdjacentToothPair,
} from '../utils/dentalSelection';

type DentitionMode = 'adulte' | 'temporaire';
type ToothShape = 'incisor-central' | 'incisor-lateral' | 'canine' | 'premolar' | 'molar-upper' | 'molar-lower';

interface ArchTooth {
  number: string;
  label: string;
  shape: ToothShape;
  x: number;
  y: number;
  /** Rotation in degrees so the buccal face points outward from the arch */
  rot: number;
  /** Outer perimeter label position */
  lx: number;
  ly: number;
  scale?: number;
}

const CX = 280;
const CY = 270;

interface BaseSlot {
  numR: string;
  numL: string;
  labelR: string;
  labelL: string;
  shape: ToothShape;
  dx: number;
  dy: number;
  rot: number;
  ldx: number;
  ldy: number;
  scale?: number;
}

/**
 * Parabolic dental arch layout modeled on the exocad DentalDB occlusal chart.
 * Coordinates represent offsets from center (CX, CY) for the patient's RIGHT side (mirrored for LEFT).
 */
const ADULT_UPPER_SLOTS: BaseSlot[] = [
  { numR: '11', numL: '21', labelR: 'Incisive centrale sup. droite', labelL: 'Incisive centrale sup. gauche', shape: 'incisor-central', dx: -17, dy: -200, rot: -6, ldx: -20, ldy: -234 },
  { numR: '12', numL: '22', labelR: 'Incisive latérale sup. droite', labelL: 'Incisive latérale sup. gauche', shape: 'incisor-lateral', dx: -47, dy: -191, rot: -20, ldx: -59, ldy: -224 },
  { numR: '13', numL: '23', labelR: 'Canine sup. droite', labelL: 'Canine sup. gauche', shape: 'canine', dx: -73, dy: -173, rot: -36, ldx: -95, ldy: -200 },
  { numR: '14', numL: '24', labelR: '1re prémolaire sup. droite', labelL: '1re prémolaire sup. gauche', shape: 'premolar', dx: -95, dy: -148, rot: -52, ldx: -127, ldy: -169 },
  { numR: '15', numL: '25', labelR: '2e prémolaire sup. droite', labelL: '2e prémolaire sup. gauche', shape: 'premolar', dx: -112, dy: -119, rot: -64, ldx: -149, ldy: -133 },
  { numR: '16', numL: '26', labelR: '1re molaire sup. droite', labelL: '1re molaire sup. gauche', shape: 'molar-upper', dx: -126, dy: -85, rot: -74, ldx: -168, ldy: -93, scale: 1.06 },
  { numR: '17', numL: '27', labelR: '2e molaire sup. droite', labelL: '2e molaire sup. gauche', shape: 'molar-upper', dx: -135, dy: -50, rot: -82, ldx: -178, ldy: -53, scale: 0.98 },
  { numR: '18', numL: '28', labelR: '3e molaire sup. droite', labelL: '3e molaire sup. gauche', shape: 'molar-upper', dx: -139, dy: -19, rot: -87, ldx: -180, ldy: -19, scale: 0.86 },
];

const ADULT_LOWER_SLOTS: BaseSlot[] = [
  { numR: '41', numL: '31', labelR: 'Incisive centrale inf. droite', labelL: 'Incisive centrale inf. gauche', shape: 'incisor-lateral', dx: -15, dy: 196, rot: 174, ldx: -18, ldy: 230, scale: 0.9 },
  { numR: '42', numL: '32', labelR: 'Incisive latérale inf. droite', labelL: 'Incisive latérale inf. gauche', shape: 'incisor-lateral', dx: -41, dy: 189, rot: 162, ldx: -51, ldy: 222, scale: 0.92 },
  { numR: '43', numL: '33', labelR: 'Canine inf. droite', labelL: 'Canine inf. gauche', shape: 'canine', dx: -66, dy: 173, rot: 146, ldx: -87, ldy: 201, scale: 0.96 },
  { numR: '44', numL: '34', labelR: '1re prémolaire inf. droite', labelL: '1re prémolaire inf. gauche', shape: 'premolar', dx: -89, dy: 148, rot: 130, ldx: -120, ldy: 171, scale: 0.96 },
  { numR: '45', numL: '35', labelR: '2e prémolaire inf. droite', labelL: '2e prémolaire inf. gauche', shape: 'premolar', dx: -108, dy: 119, rot: 118, ldx: -145, ldy: 134, scale: 0.98 },
  { numR: '46', numL: '36', labelR: '1re molaire inf. droite', labelL: '1re molaire inf. gauche', shape: 'molar-lower', dx: -124, dy: 85, rot: 106, ldx: -166, ldy: 93, scale: 1.06 },
  { numR: '47', numL: '37', labelR: '2e molaire inf. droite', labelL: '2e molaire inf. gauche', shape: 'molar-lower', dx: -134, dy: 50, rot: 98, ldx: -177, ldy: 53, scale: 0.98 },
  { numR: '48', numL: '38', labelR: '3e molaire inf. droite', labelL: '3e molaire inf. gauche', shape: 'molar-lower', dx: -138, dy: 19, rot: 93, ldx: -179, ldy: 19, scale: 0.86 },
];

const CHILD_UPPER_SLOTS: BaseSlot[] = [
  { numR: '51', numL: '61', labelR: 'Incisive centrale temp. sup. droite', labelL: 'Incisive centrale temp. sup. gauche', shape: 'incisor-central', dx: -18, dy: -165, rot: -8, ldx: -22, ldy: -200, scale: 0.9 },
  { numR: '52', numL: '62', labelR: 'Incisive latérale temp. sup. droite', labelL: 'Incisive latérale temp. sup. gauche', shape: 'incisor-lateral', dx: -48, dy: -155, rot: -24, ldx: -63, ldy: -186, scale: 0.86 },
  { numR: '53', numL: '63', labelR: 'Canine temp. sup. droite', labelL: 'Canine temp. sup. gauche', shape: 'canine', dx: -75, dy: -134, rot: -42, ldx: -102, ldy: -159, scale: 0.88 },
  { numR: '54', numL: '64', labelR: '1re molaire temp. sup. droite', labelL: '1re molaire temp. sup. gauche', shape: 'molar-upper', dx: -99, dy: -102, rot: -60, ldx: -136, ldy: -119, scale: 0.86 },
  { numR: '55', numL: '65', labelR: '2e molaire temp. sup. droite', labelL: '2e molaire temp. sup. gauche', shape: 'molar-upper', dx: -114, dy: -66, rot: -74, ldx: -156, ldy: -73, scale: 0.94 },
];

const CHILD_LOWER_SLOTS: BaseSlot[] = [
  { numR: '81', numL: '71', labelR: 'Incisive centrale temp. inf. droite', labelL: 'Incisive centrale temp. inf. gauche', shape: 'incisor-lateral', dx: -16, dy: 162, rot: 172, ldx: -20, ldy: 196, scale: 0.82 },
  { numR: '82', numL: '72', labelR: 'Incisive latérale temp. inf. droite', labelL: 'Incisive latérale temp. inf. gauche', shape: 'incisor-lateral', dx: -44, dy: 153, rot: 158, ldx: -57, ldy: 185, scale: 0.84 },
  { numR: '83', numL: '73', labelR: 'Canine temp. inf. droite', labelL: 'Canine temp. inf. gauche', shape: 'canine', dx: -71, dy: 133, rot: 140, ldx: -96, ldy: 158, scale: 0.86 },
  { numR: '84', numL: '74', labelR: '1re molaire temp. inf. droite', labelL: '1re molaire temp. inf. gauche', shape: 'molar-lower', dx: -95, dy: 102, rot: 122, ldx: -131, ldy: 118, scale: 0.86 },
  { numR: '85', numL: '75', labelR: '2e molaire temp. inf. droite', labelL: '2e molaire temp. inf. gauche', shape: 'molar-lower', dx: -112, dy: 66, rot: 108, ldx: -153, ldy: 73, scale: 0.94 },
];

function buildArch(slots: BaseSlot[]): ArchTooth[] {
  const right: ArchTooth[] = slots.map((s) => ({
    number: s.numR,
    label: s.labelR,
    shape: s.shape,
    x: CX + s.dx,
    y: CY + s.dy,
    rot: s.rot,
    lx: CX + s.ldx,
    ly: CY + s.ldy,
    scale: s.scale ?? 1,
  }));
  const left: ArchTooth[] = slots.map((s) => ({
    number: s.numL,
    label: s.labelL,
    shape: s.shape,
    x: CX - s.dx,
    y: CY + s.dy,
    rot: -s.rot,
    lx: CX - s.ldx,
    ly: CY + s.ldy,
    scale: s.scale ?? 1,
  }));
  return [...[...right].reverse(), ...left];
}

const ADULT_UPPER = buildArch(ADULT_UPPER_SLOTS);
const ADULT_LOWER = buildArch(ADULT_LOWER_SLOTS);
const CHILD_UPPER = buildArch(CHILD_UPPER_SLOTS);
const CHILD_LOWER = buildArch(CHILD_LOWER_SLOTS);

const ALL_TEETH: ArchTooth[] = [
  ...ADULT_UPPER,
  ...ADULT_LOWER,
  ...CHILD_UPPER,
  ...CHILD_LOWER,
];

const TOOTH_BY_NUMBER = new Map<string, ArchTooth>(
  ALL_TEETH.map((t) => [t.number, t])
);

export type DentalWork = PriceItem | OnDemandWork;

const PRICE_ITEM_BY_ID = new Map<string, PriceItem>(
  PRICE_ITEMS.map((item) => [item.id, item])
);

const ALL_DENTAL_WORKS: DentalWork[] = [...PRICE_ITEMS, ...EXTRA_ON_DEMAND_ITEMS];

const WORK_BY_ID = new Map<string, DentalWork>(
  ALL_DENTAL_WORKS.map((work) => [work.id, work])
);

const TOOTH_ORDER = [
  ...ADULT_UPPER,
  ...[...ADULT_LOWER].reverse(),
  ...CHILD_UPPER,
  ...[...CHILD_LOWER].reverse(),
].map((t) => t.number);

export function sortTeeth(teeth: string[]): string[] {
  return [...teeth].sort((a, b) => TOOTH_ORDER.indexOf(a) - TOOTH_ORDER.indexOf(b));
}

export function getToothLabel(number: string): string {
  return TOOTH_BY_NUMBER.get(number)?.label ?? `Dent ${number}`;
}

export function getPriceItemById(id: string | undefined): PriceItem | undefined {
  if (!id) return undefined;
  return PRICE_ITEM_BY_ID.get(id);
}

export function getWorkById(id: string | undefined): DentalWork | undefined {
  if (!id) return undefined;
  return WORK_BY_ID.get(id);
}

interface CategoryVisualTheme {
  icon: LucideIcon;
  imageUrl: string;
  imageFit?: 'cover' | 'contain';
  /** Hex fill applied to the occlusal SVG crown */
  svgFill: string;
  svgStroke: string;
  svgFissure: string;
  /** Hex accent used for category icon chips and borders */
  accentHex: string;
  softBgHex: string;
  borderHex: string;
  activeRingHex: string;
}

const CATEGORY_THEMES: Record<CategoryId, CategoryVisualTheme> = {
  'zircone-vitro': {
    icon: Gem,
    imageUrl: '/assets/aistudio/Couronne-full-Zircone_b3c6ac57.jpg',
    imageFit: 'contain',
    svgFill: '#0e7490',
    svgStroke: '#155e75',
    svgFissure: '#cffafe',
    accentHex: '#0e7490',
    softBgHex: '#ecfeff',
    borderHex: '#a5f3fc',
    activeRingHex: '#06b6d4',
  },
  'ceramo-metallique': {
    icon: Shield,
    imageUrl: '/assets/aistudio/COURONNE_CERAMO_METALLIQUE_1011a310.jpg',
    imageFit: 'cover',
    svgFill: '#3730a3',
    svgStroke: '#312e81',
    svgFissure: '#e0e7ff',
    accentHex: '#3730a3',
    softBgHex: '#eef2ff',
    borderHex: '#c7d2fe',
    activeRingHex: '#6366f1',
  },
  conjointes: {
    icon: Crown,
    imageUrl: '/assets/aistudio/COURONNE_COULEE_ed5f87df.jfif',
    imageFit: 'cover',
    svgFill: '#b45309',
    svgStroke: '#92400e',
    svgFissure: '#fef3c7',
    accentHex: '#b45309',
    softBgHex: '#fffbeb',
    borderHex: '#fde68a',
    activeRingHex: '#f59e0b',
  },
  amovibles: {
    icon: Layers,
    imageUrl: '/assets/aistudio/PLAQUE_POUR_CHASSIS_METALLIQUE_fcc99ad5.jfif',
    imageFit: 'cover',
    svgFill: '#047857',
    svgStroke: '#065f46',
    svgFissure: '#d1fae5',
    accentHex: '#047857',
    softBgHex: '#ecfdf5',
    borderHex: '#a7f3d0',
    activeRingHex: '#10b981',
  },
  flexites: {
    icon: Waves,
    imageUrl: '/assets/aistudio/PROTHESE_TOTAL_FLEXITE_5cc29626.jpg',
    imageFit: 'cover',
    svgFill: '#6d28d9',
    svgStroke: '#5b21b6',
    svgFissure: '#ede9fe',
    accentHex: '#6d28d9',
    softBgHex: '#f5f3ff',
    borderHex: '#ddd6fe',
    activeRingHex: '#8b5cf6',
  },
  reparations: {
    icon: Wrench,
    imageUrl: '/assets/aistudio/REPARATION_d91d018d.png',
    imageFit: 'cover',
    svgFill: '#be123c',
    svgStroke: '#9f1239',
    svgFissure: '#ffe4e6',
    accentHex: '#be123c',
    softBgHex: '#fff1f2',
    borderHex: '#fecdd3',
    activeRingHex: '#f43f5e',
  },
  orthodontie: {
    icon: Smile,
    imageUrl: '/assets/aistudio/GOUTTIERE_DE_CONTENTION_8be8c690.jpg',
    imageFit: 'cover',
    svgFill: '#0369a1',
    svgStroke: '#075985',
    svgFissure: '#e0f2fe',
    accentHex: '#0369a1',
    softBgHex: '#f0f9ff',
    borderHex: '#bae6fd',
    activeRingHex: '#0ea5e9',
  },
  impression: {
    icon: Box,
    imageUrl: '/assets/aistudio/MODELE_IMPRIME_76b9b83c.jpg',
    imageFit: 'contain',
    svgFill: '#c2410c',
    svgStroke: '#9a3412',
    svgFissure: '#ffedd5',
    accentHex: '#c2410c',
    softBgHex: '#fff7ed',
    borderHex: '#fed7aa',
    activeRingHex: '#f97316',
  },
};

/**
 * Distinct accent hues for subcategory icon badges so each item feels visually distinct
 * while keeping the parent category immediately recognizable.
 */
const SUBCATEGORY_BADGE_COLORS = [
  '#0e7490',
  '#3730a3',
  '#b45309',
  '#047857',
  '#6d28d9',
  '#be123c',
  '#0369a1',
  '#c2410c',
  '#0f766e',
  '#4338ca',
  '#a16207',
  '#15803d',
  '#7e22ce',
];

function getSubCategoryIcon(item: DentalWork): LucideIcon {
  const n = item.name.toLowerCase();
  if (n.includes('implant') || n.includes('all on 4') || n.includes('barre') || n.includes('i-bar')) return Anchor;
  if (n.includes('facette')) return Sparkles;
  if (n.includes('inlay') || n.includes('onlay')) return Puzzle;
  if (n.includes('bridge')) return Component;
  if (n.includes('chape') || n.includes('chappe') || n.includes('armature') || n.includes('guide')) return ShieldCheck;
  if (n.includes('e-max') || n.includes('zircone') || n.includes('vitro')) return Gem;
  if (n.includes('couronne') || n.includes('jacket') || n.includes('c. coulée')) return Crown;
  if (n.includes('wax') || n.includes('gencive') || n.includes('pilier')) return CircleDot;
  if (n.includes('plaque') || n.includes('châssis') || n.includes('attachement') || n.includes('crochet')) return Layers;
  if (n.includes('ppa') || n.includes('p total') || n.includes('prothèse totale') || n.includes('complet')) return Waves;
  if (n.includes('gouttière') || n.includes('blanchiment') || n.includes('contention') || n.includes('protège')) return Smile;
  if (n.includes('model') || n.includes('imprimé')) return Box;
  if (n.includes('rebasage') || n.includes('grille') || n.includes('renfort')) return Disc;
  if (n.includes('réparation') || n.includes('adjonction') || n.includes('intégrale')) return Wrench;
  return CATEGORY_THEMES[item.categoryId].icon;
}

/**
 * Exocad DentalDB-style occlusal view crown vector with anatomical cusp fissures.
 */
function OcclusalCrown({
  shape,
  selected,
  hovered,
  categoryTheme,
  active,
}: {
  shape: ToothShape;
  selected: boolean;
  hovered: boolean;
  categoryTheme?: CategoryVisualTheme;
  active: boolean;
}) {
  const fill = categoryTheme
    ? categoryTheme.svgFill
    : selected
      ? '#082a4e'
      : hovered
        ? '#e6f6f7'
        : '#ffffff';
  const stroke = active
    ? '#e5c17b'
    : categoryTheme
      ? categoryTheme.svgStroke
      : selected
        ? '#051c35'
        : hovered
          ? '#1f8286'
          : '#64748b';
  const strokeWidth = active ? '2.5' : categoryTheme ? '1.8' : '1.5';
  const fissure = active
    ? '#fef3c7'
    : categoryTheme
      ? categoryTheme.svgFissure
      : selected
        ? '#5cd0d5'
        : hovered
          ? '#2d9fa5'
          : '#94a3b8';

  switch (shape) {
    case 'incisor-central':
      return (
        <g>
          <path
            d="M-13,-5 C-13,-9.5 -7,-11 0,-11 C7,-11 13,-9.5 13,-5 C13,1 10,8 5.5,9.5 C2,10.5 -2,10.5 -5.5,9.5 C-10,8 -13,1 -13,-5 Z"
            fill={fill}
            stroke={stroke}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
          />
          {/* Incisal edge & lingual cingulum */}
          <path d="M-9,-4.5 Q0,-6.8 9,-4.5" fill="none" stroke={fissure} strokeWidth="1.2" strokeLinecap="round" />
          <path d="M-4.5,4.2 Q0,6.5 4.5,4.2" fill="none" stroke={fissure} strokeWidth="0.95" strokeLinecap="round" />
        </g>
      );
    case 'incisor-lateral':
      return (
        <g>
          <path
            d="M-10.5,-4.5 C-10.5,-8.5 -5.5,-9.5 0,-9.5 C5.5,-9.5 10.5,-8.5 10.5,-4.5 C10.5,1 8,7.5 4,8.8 C1.5,9.5 -1.5,9.5 -4,8.8 C-8,7.5 -10.5,1 -10.5,-4.5 Z"
            fill={fill}
            stroke={stroke}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
          />
          <path d="M-7,-3.8 Q0,-5.8 7,-3.8" fill="none" stroke={fissure} strokeWidth="1.15" strokeLinecap="round" />
          <path d="M-3.5,3.8 Q0,5.5 3.5,3.8" fill="none" stroke={fissure} strokeWidth="0.9" strokeLinecap="round" />
        </g>
      );
    case 'canine':
      return (
        <g>
          <path
            d="M0,-12 C5.5,-11.5 10.5,-6 10.5,0.5 C10.5,6.8 6.2,11 0,11.5 C-6.2,11 -10.5,6.8 -10.5,0.5 C-10.5,-6 -5.5,-11.5 0,-12 Z"
            fill={fill}
            stroke={stroke}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
          />
          {/* Cusp tip & labial/lingual ridges */}
          <path d="M0,-6.8 L0,5.8 M-5.5,-1 Q0,-3.5 5.5,-1" fill="none" stroke={fissure} strokeWidth="1.15" strokeLinecap="round" />
        </g>
      );
    case 'premolar':
      return (
        <g>
          <path
            d="M-11.5,-3 C-11.5,-8.8 -6.5,-12 0,-12 C6.5,-12 11.5,-8.8 11.5,-3 V3 C11.5,8.8 6.5,12 0,12 C-6.5,12 -11.5,8.8 -11.5,3 Z"
            fill={fill}
            stroke={stroke}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
          />
          {/* Central developmental groove */}
          <path
            d="M-6.8,0 H6.8 M-5,-2.8 L-3.2,0 L-5,2.8 M5,-2.8 L3.2,0 L5,2.8"
            fill="none"
            stroke={fissure}
            strokeWidth="1.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      );
    case 'molar-upper':
      return (
        <g>
          <path
            d="M-14.5,-5.5 C-14.5,-11.2 -9.5,-14 -3.5,-13.2 C-1,-12.8 1,-12.8 3.5,-13.2 C9.5,-14 14.5,-11.2 14.5,-5.5 V5.5 C14.5,11.2 9.5,14 3.5,13.2 C1,12.8 -1,12.8 -3.5,13.2 C-9.5,14 -14.5,11.2 -14.5,5.5 Z"
            fill={fill}
            stroke={stroke}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
          />
          {/* Classic upper molar oblique/H fissure anatomy */}
          <path
            d="M-9.5,-1.2 Q-2,1 2.5,-1.5 Q6,-3.2 9.5,-0.5 M-2.2,-8.5 L-1.2,0.5 L0.8,9 M3.8,-8.8 L2.4,-1.2 L6,7.5"
            fill="none"
            stroke={fissure}
            strokeWidth="1.15"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      );
    case 'molar-lower':
      return (
        <g>
          <path
            d="M-15,-4.8 C-15,-10.8 -10.2,-13.8 -4.5,-13.2 C-1.5,-12.8 1.5,-12.8 4.5,-13.2 C10.2,-13.8 15,-10.8 15,-4.8 V5 C15,11 10.2,13.8 4.5,13 C1.5,12.6 -1.5,12.6 -4.5,13 C-10.2,13.8 -15,11 -15,5 Z"
            fill={fill}
            stroke={stroke}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
          />
          {/* Classic lower molar Y/cruciate 5-cusp fissure pattern */}
          <path
            d="M-10.2,0.5 H10.2 M0,-8.5 V9 M-5.2,-8 L-3.2,0.5 M5.2,-8 L3.2,0.5"
            fill="none"
            stroke={fissure}
            strokeWidth="1.15"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      );
  }
}

interface DentalChartProps {
  selectedTeeth: string[];
  onChange: (teeth: string[]) => void;
  toothRestorations?: Record<string, string>;
  onToothRestorationsChange?: (next: Record<string, string>) => void;
  bridgeLinks?: string[];
  onBridgeLinksChange?: (next: string[]) => void;
}

export function DentalChart({
  selectedTeeth,
  onChange,
  toothRestorations,
  onToothRestorationsChange,
  bridgeLinks,
  onBridgeLinksChange,
}: DentalChartProps) {
  const [mode, setMode] = useState<DentitionMode>('adulte');
  const [hoveredTooth, setHoveredTooth] = useState<ArchTooth | null>(null);
  const [hoveredBridgePair, setHoveredBridgePair] = useState<AdjacentToothPair | null>(null);
  const [internalRestorations, setInternalRestorations] = useState<Record<string, string>>({});
  const [internalBridgeLinks, setInternalBridgeLinks] = useState<string[]>([]);
  const [activeTooth, setActiveTooth] = useState<string | null>(null);
  const [activeCategoryId, setActiveCategoryId] = useState<CategoryId>('zircone-vitro');
  const [appliedAllNotice, setAppliedAllNotice] = useState(false);
  const [ctrlPressed, setCtrlPressed] = useState(false);
  const [lastAssignedWorkId, setLastAssignedWorkId] = useState<string | null>(null);
  const [ctrlCopyNotice, setCtrlCopyNotice] = useState<string | null>(null);
  const ctrlNoticeTimerRef = useRef<number | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const markImageBroken = (id: string) => {
    setBrokenImages((prev) => (prev[id] ? prev : { ...prev, [id]: true }));
  };

  const restorations = toothRestorations ?? internalRestorations;
  const updateRestorations = (next: Record<string, string>) => {
    if (onToothRestorationsChange) {
      onToothRestorationsChange(next);
    } else {
      setInternalRestorations(next);
    }
  };

  const activeBridgeLinks = useMemo(
    () => pruneBridgeLinks(bridgeLinks ?? internalBridgeLinks, selectedTeeth),
    [bridgeLinks, internalBridgeLinks, selectedTeeth]
  );

  const updateBridgeLinks = (next: string[]) => {
    const cleaned = pruneBridgeLinks(next, selectedTeeth);
    if (onBridgeLinksChange) {
      onBridgeLinksChange(cleaned);
    } else {
      setInternalBridgeLinks(cleaned);
    }
  };

  const handleToggleBridge = (a: string, b: string) => {
    updateBridgeLinks(toggleBridgeLink(activeBridgeLinks, a, b));
  };

  const upperTeeth = mode === 'adulte' ? ADULT_UPPER : CHILD_UPPER;
  const lowerTeeth = mode === 'adulte' ? ADULT_LOWER : CHILD_LOWER;

  const upperNumbers = upperTeeth.map((t) => t.number);
  const lowerNumbers = lowerTeeth.map((t) => t.number);

  const sortedSelection = useMemo(() => sortTeeth(selectedTeeth), [selectedTeeth]);

  const adjacentPairs = useMemo(
    () => getAdjacentSelectedPairs(selectedTeeth, mode),
    [selectedTeeth, mode]
  );

  const bridgeLinkSet = useMemo(() => new Set(activeBridgeLinks), [activeBridgeLinks]);

  const bridgeGroups = useMemo(
    () => computeBridgeGroups(selectedTeeth, activeBridgeLinks),
    [selectedTeeth, activeBridgeLinks]
  );

  const bridgeSpanByTooth = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const group of bridgeGroups) {
      for (const toothNum of group) {
        map.set(toothNum, group);
      }
    }
    return map;
  }, [bridgeGroups]);

  const teethWithAdjacentSet = useMemo(() => {
    const set = new Set<string>();
    for (const pair of getAdjacentSelectedPairs(selectedTeeth)) {
      set.add(pair.a);
      set.add(pair.b);
    }
    return set;
  }, [selectedTeeth]);

  // Keep activeTooth valid if external selectedTeeth shrinks
  useEffect(() => {
    if (activeTooth && !selectedTeeth.includes(activeTooth)) {
      setActiveTooth(null);
    }
  }, [activeTooth, selectedTeeth]);

  // Allow Escape key to close the active tooth icon picker
  useEffect(() => {
    if (!activeTooth) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setActiveTooth(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeTooth]);

  // Track Control key state so holding Ctrl copies designations onto other clicked teeth
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Control' || event.key === 'Meta') {
        setCtrlPressed(true);
      }
    };
    const handleKeyUp = (event: KeyboardEvent) => {
      if (event.key === 'Control' || event.key === 'Meta') {
        setCtrlPressed(false);
      }
    };
    const handleWindowBlur = () => {
      setCtrlPressed(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleWindowBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleWindowBlur);
      if (ctrlNoticeTimerRef.current !== null) {
        window.clearTimeout(ctrlNoticeTimerRef.current);
      }
    };
  }, []);

  // Clear remembered designation when the chart is reset externally (e.g., new order)
  useEffect(() => {
    if (selectedTeeth.length === 0 && Object.keys(restorations).length === 0 && lastAssignedWorkId) {
      setLastAssignedWorkId(null);
      setCtrlCopyNotice(null);
    }
  }, [selectedTeeth.length, restorations, lastAssignedWorkId]);

  const activeCategoryItems = useMemo(() => {
    const priced = PRICE_ITEMS.filter((item) => item.categoryId === activeCategoryId).map(
      (item) => ({ work: item as DentalWork, isOnDemand: false })
    );
    const onDemand = EXTRA_ON_DEMAND_ITEMS.filter(
      (work) => work.categoryId === activeCategoryId
    ).map((work) => ({ work: work as DentalWork, isOnDemand: true }));
    return [...priced, ...onDemand];
  }, [activeCategoryId]);

  const activeCategoryInfo = useMemo(
    () => CATEGORIES.find((c) => c.id === activeCategoryId) ?? CATEGORIES[0],
    [activeCategoryId]
  );

  const openEditorForTooth = (num: string) => {
    setActiveTooth(num);
    const existingItem = getWorkById(restorations[num]);
    if (existingItem) {
      setActiveCategoryId(existingItem.categoryId);
    }
    setAppliedAllNotice(false);
  };

  const removeTooth = (num: string) => {
    const remaining = selectedTeeth.filter((t) => t !== num);
    onChange(remaining);
    if (restorations[num]) {
      const nextRestorations = { ...restorations };
      delete nextRestorations[num];
      updateRestorations(nextRestorations);
    }
    const prunedLinks = pruneBridgeLinks(activeBridgeLinks, remaining);
    if (prunedLinks.length !== activeBridgeLinks.length) {
      if (onBridgeLinksChange) {
        onBridgeLinksChange(prunedLinks);
      } else {
        setInternalBridgeLinks(prunedLinks);
      }
    }
    if (activeTooth === num) {
      setActiveTooth(null);
    }
  };

  const getSourceWorkIdForCopy = (): string | undefined => {
    if (activeTooth && restorations[activeTooth] && getWorkById(restorations[activeTooth])) {
      return restorations[activeTooth];
    }
    if (lastAssignedWorkId && getWorkById(lastAssignedWorkId)) {
      return lastAssignedWorkId;
    }
    for (const toothNum of sortedSelection) {
      const workId = restorations[toothNum];
      if (workId && getWorkById(workId)) return workId;
    }
    return undefined;
  };

  const showCtrlCopyNotice = (message: string) => {
    if (ctrlNoticeTimerRef.current !== null) {
      window.clearTimeout(ctrlNoticeTimerRef.current);
    }
    setCtrlCopyNotice(message);
    ctrlNoticeTimerRef.current = window.setTimeout(() => {
      setCtrlCopyNotice(null);
      ctrlNoticeTimerRef.current = null;
    }, 2600);
  };

  const toggleTooth = (num: string, withCtrl = false) => {
    const sourceWorkId = withCtrl ? getSourceWorkIdForCopy() : undefined;
    const result = resolveToothClick({
      selectedTeeth,
      restorations,
      activeTooth,
      clickedTooth: num,
      ctrlPressed: withCtrl,
      sourceWorkId,
      sortTeeth,
    });

    if (result.copied && result.copiedWorkId) {
      onChange(result.selectedTeeth);
      updateRestorations(result.restorations);
      setActiveTooth(result.activeTooth);
      setLastAssignedWorkId(result.copiedWorkId);
      setAppliedAllNotice(false);
      const copiedItem = getWorkById(result.copiedWorkId);
      if (copiedItem) {
        setActiveCategoryId(copiedItem.categoryId);
        showCtrlCopyNotice(`« ${copiedItem.name} » copiée sur la dent ${num}`);
      }
      return;
    }

    if (result.shouldRemove) {
      removeTooth(num);
    } else {
      onChange(result.selectedTeeth);
      openEditorForTooth(num);
    }
  };

  const toggleArch = (archNumbers: string[]) => {
    const allSelected = archNumbers.every((n) => selectedTeeth.includes(n));
    if (allSelected) {
      const remaining = selectedTeeth.filter((n) => !archNumbers.includes(n));
      onChange(remaining);
      const nextRestorations: Record<string, string> = {};
      for (const [k, v] of Object.entries(restorations)) {
        if (remaining.includes(k)) nextRestorations[k] = v;
      }
      updateRestorations(nextRestorations);
      const prunedLinks = pruneBridgeLinks(activeBridgeLinks, remaining);
      if (prunedLinks.length !== activeBridgeLinks.length) {
        if (onBridgeLinksChange) {
          onBridgeLinksChange(prunedLinks);
        } else {
          setInternalBridgeLinks(prunedLinks);
        }
      }
      if (activeTooth && archNumbers.includes(activeTooth)) {
        setActiveTooth(null);
      }
    } else {
      const merged = new Set([...selectedTeeth, ...archNumbers]);
      onChange(sortTeeth(Array.from(merged)));
    }
  };

  const clearAll = () => {
    onChange([]);
    updateRestorations({});
    if (onBridgeLinksChange) {
      onBridgeLinksChange([]);
    } else {
      setInternalBridgeLinks([]);
    }
    setActiveTooth(null);
    setHoveredBridgePair(null);
    setLastAssignedWorkId(null);
    setCtrlCopyNotice(null);
    setAppliedAllNotice(false);
  };

  const assignRestoration = (toothNum: string, itemId: string) => {
    const nextRestorations = { ...restorations };
    if (itemId) {
      nextRestorations[toothNum] = itemId;
      setLastAssignedWorkId(itemId);
    } else {
      delete nextRestorations[toothNum];
    }
    updateRestorations(nextRestorations);
    setAppliedAllNotice(false);
  };

  const applyActiveRestorationToAll = () => {
    if (!activeTooth) return;
    const itemId = restorations[activeTooth];
    if (!itemId) return;
    const nextRestorations: Record<string, string> = { ...restorations };
    for (const toothNum of sortedSelection) {
      nextRestorations[toothNum] = itemId;
    }
    updateRestorations(nextRestorations);
    setLastAssignedWorkId(itemId);
    setAppliedAllNotice(true);
    window.setTimeout(() => setAppliedAllNotice(false), 2200);
  };

  const allUpperSelected = upperNumbers.every((n) => selectedTeeth.includes(n));
  const allLowerSelected = lowerNumbers.every((n) => selectedTeeth.includes(n));

  const activeRestorationItem = activeTooth
    ? getWorkById(restorations[activeTooth])
    : undefined;

  const ctrlCopySourceItem = getWorkById(getSourceWorkIdForCopy());
  const ctrlCopySourceTooth = useMemo(() => {
    if (activeTooth && restorations[activeTooth] && getWorkById(restorations[activeTooth])) {
      return activeTooth;
    }
    if (lastAssignedWorkId) {
      const match = sortedSelection.find((num) => restorations[num] === lastAssignedWorkId);
      if (match) return match;
    }
    return sortedSelection.find((num) => Boolean(getWorkById(restorations[num]))) ?? null;
  }, [activeTooth, restorations, lastAssignedWorkId, sortedSelection, getWorkById]);

  const usedCategoryIds = useMemo(() => {
    const ids = new Set<CategoryId>();
    for (const num of sortedSelection) {
      const item = getWorkById(restorations[num]);
      if (item) ids.add(item.categoryId);
    }
    return Array.from(ids);
  }, [sortedSelection, restorations]);

  const renderArchTeeth = (teeth: ArchTooth[]) =>
    teeth.map((tooth) => {
      const selected = selectedTeeth.includes(tooth.number);
      const hovered = hoveredTooth?.number === tooth.number;
      const assignedItem = getWorkById(restorations[tooth.number]);
      const categoryTheme = assignedItem ? CATEGORY_THEMES[assignedItem.categoryId] : undefined;
      const isActive = activeTooth === tooth.number;

      return (
        <g
          key={tooth.number}
          role="button"
          tabIndex={0}
          aria-pressed={selected}
          aria-label={`Dent ${tooth.number} — ${tooth.label}${
            assignedItem ? ` (${assignedItem.name})` : ''
          }`}
          onClick={(e) => toggleTooth(tooth.number, e.ctrlKey || e.metaKey || ctrlPressed)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              toggleTooth(tooth.number, e.ctrlKey || e.metaKey || ctrlPressed);
            }
          }}
          onMouseEnter={() => setHoveredTooth(tooth)}
          onMouseLeave={() => setHoveredTooth((cur) => (cur?.number === tooth.number ? null : cur))}
          onFocus={() => setHoveredTooth(tooth)}
          onBlur={() => setHoveredTooth((cur) => (cur?.number === tooth.number ? null : cur))}
          className="cursor-pointer focus:outline-none"
        >
          {/* Invisible hit target for reliable touch/click */}
          <circle cx={tooth.x} cy={tooth.y} r="18" fill="transparent" />

          {/* Subtle active tooth halo */}
          {isActive && (
            <circle
              cx={tooth.x}
              cy={tooth.y}
              r="18"
              fill="rgba(229, 193, 123, 0.2)"
              stroke="#e5c17b"
              strokeWidth="1.4"
            />
          )}

          {/* Occlusal tooth crown positioned and rotated tangent to arch */}
          <g
            transform={`translate(${tooth.x} ${tooth.y}) rotate(${tooth.rot}) scale(${
              (tooth.scale ?? 1) * (hovered ? 1.07 : 1)
            })`}
            className="transition-transform duration-150"
          >
            <OcclusalCrown
              shape={tooth.shape}
              selected={selected}
              hovered={hovered}
              categoryTheme={categoryTheme}
              active={isActive}
            />
          </g>

          {/* Outer perimeter FDI tooth number */}
          <text
            x={tooth.lx}
            y={tooth.ly}
            textAnchor="middle"
            dominantBaseline="central"
            className="select-none font-mono text-[11px] font-semibold tabular-nums transition-colors"
            fill={
              isActive
                ? '#051b31'
                : categoryTheme
                  ? categoryTheme.accentHex
                  : selected
                    ? '#082a4e'
                    : hovered
                      ? '#1f8286'
                      : '#64748b'
            }
          >
            {tooth.number}
          </text>
        </g>
      );
    });

  return (
    <div className="rounded-lg border border-[#dce5ec] bg-[#f4f7f9]/70 p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-[#082a4e]">
            Schéma dentaire interactif
          </p>
          <p className="text-xs text-[#66798c]">
            Cliquez sur une dent pour choisir la restauration · Maintenez Ctrl et cliquez pour
            copier la désignation · Cliquez sur le petit cercle entre deux dents adjacentes pour
            créer un bridge.
          </p>
        </div>

        {/* Adult / Primary segmented switcher */}
        <div className="inline-flex self-start rounded-md border border-[#dce5ec] bg-white p-0.5">
          <button
            type="button"
            onClick={() => setMode('adulte')}
            aria-pressed={mode === 'adulte'}
            className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'adulte'
                ? 'bg-[#082a4e] text-white'
                : 'text-[#4a5d70] hover:text-[#082a4e]'
            }`}
          >
            Adulte
          </button>
          <button
            type="button"
            onClick={() => setMode('temporaire')}
            aria-pressed={mode === 'temporaire'}
            className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'temporaire'
                ? 'bg-[#082a4e] text-white'
                : 'text-[#4a5d70] hover:text-[#082a4e]'
            }`}
          >
            Lactéale
          </button>
        </div>
      </div>

      {/* Quick arch selection buttons */}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => toggleArch(upperNumbers)}
          className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
            allUpperSelected
              ? 'border-[#082a4e] bg-[#082a4e] text-white'
              : 'border-[#dce5ec] bg-white text-[#4a5d70] hover:border-[#082a4e]/40 hover:text-[#082a4e]'
          }`}
        >
          Arcade sup.
        </button>
        <button
          type="button"
          onClick={() => toggleArch(lowerNumbers)}
          className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
            allLowerSelected
              ? 'border-[#082a4e] bg-[#082a4e] text-white'
              : 'border-[#dce5ec] bg-white text-[#4a5d70] hover:border-[#082a4e]/40 hover:text-[#082a4e]'
          }`}
        >
          Arcade inf.
        </button>
        {selectedTeeth.length > 0 && (
          <button
            type="button"
            onClick={clearAll}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-[#66798c] hover:text-red-700 transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            <span>Effacer</span>
          </button>
        )}
      </div>
      {ctrlCopySourceItem && (
        <div
          data-testid="ctrl-copy-hint"
          role="note"
          className={`mt-2.5 flex items-start gap-2 rounded-md border px-3 py-2 text-xs transition-colors ${
            ctrlPressed
              ? 'border-[#082a4e] bg-[#082a4e] text-white shadow-xs'
              : 'border-[#1f8286]/45 bg-[#eaf7f7] text-[#082a4e]'
          }`}
        >
          <Copy
            className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
              ctrlPressed ? 'text-[#5cd0d5]' : 'text-[#1f8286]'
            }`}
            aria-hidden="true"
          />
          <p className="leading-snug">
            {ctrlPressed ? (
              <>
                <span className="font-semibold">Mode copie actif</span>{' '}
                <kbd className="mx-0.5 inline-flex items-center rounded border border-white/30 bg-white/15 px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none text-white">
                  Ctrl
                </kbd>{' '}
                : cliquez sur d’autres dents pour coller{' '}
                <span className="font-semibold text-[#5cd0d5]">
                  « {ctrlCopySourceItem.name} »
                </span>
                .
              </>
            ) : (
              <>
                <span className="font-semibold">Astuce :</span> laissez la touche{' '}
                <kbd className="mx-0.5 inline-flex items-center rounded border border-[#1f8286]/50 bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none text-[#082a4e] shadow-[0_1px_0_rgba(8,42,78,0.18)]">
                  Ctrl
                </kbd>{' '}
                enfoncée et cliquez sur d’autres dents pour coller{' '}
                <span className="font-semibold text-[#1f8286]">
                  « {ctrlCopySourceItem.name} »
                </span>
                .
              </>
            )}
          </p>
        </div>
      )}
      {ctrlCopyNotice && (
        <p
          role="status"
          aria-live="polite"
          className="mt-2 rounded-md border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-900"
        >
          {ctrlCopyNotice}
        </p>
      )}

      {/* Exocad-style parabolic dental arch SVG */}
      <div className="mt-4 rounded-lg border border-[#dce5ec] bg-white px-2 py-3 sm:px-4">
        <svg
          viewBox="0 0 560 540"
          role="group"
          aria-label="Odontogramme interactif en arcade"
          className="mx-auto block h-auto w-full max-w-[460px]"
        >
          <defs>
            <marker
              id="ddl-bridge-arrow-amber"
              viewBox="0 0 10 10"
              refX="8.5"
              refY="5"
              markerWidth="6.5"
              markerHeight="6.5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 9 5 L 0 9 z" fill="#d97706" />
            </marker>
            <marker
              id="ddl-bridge-arrow-emerald"
              viewBox="0 0 10 10"
              refX="8.5"
              refY="5"
              markerWidth="6.5"
              markerHeight="6.5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 9 5 L 0 9 z" fill="#059669" />
            </marker>
          </defs>
          {/* Subtle horseshoe guide curves */}
          <path
            d={
              mode === 'adulte'
                ? 'M 141 251 C 141 118, 200 68, 280 68 C 360 68, 419 118, 419 251'
                : 'M 166 204 C 166 125, 215 102, 280 102 C 345 102, 394 125, 394 204'
            }
            fill="none"
            stroke="#e8eff4"
            strokeWidth="20"
            strokeLinecap="round"
          />
          <path
            d={
              mode === 'adulte'
                ? 'M 142 289 C 142 418, 204 468, 280 468 C 356 468, 418 418, 418 289'
                : 'M 168 336 C 168 412, 216 434, 280 434 C 344 434, 392 412, 392 336'
            }
            fill="none"
            stroke="#e8eff4"
            strokeWidth="20"
            strokeLinecap="round"
          />

          {/* Quadrant crosshairs */}
          <line
            x1="280"
            y1="26"
            x2="280"
            y2="514"
            stroke="#e2e9ee"
            strokeWidth="1"
            strokeDasharray="3 4"
          />
          <line
            x1="82"
            y1="270"
            x2="478"
            y2="270"
            stroke="#e2e9ee"
            strokeWidth="1"
            strokeDasharray="3 4"
          />

          {/* Right / Left patient labels on the occlusal midline */}
          <text
            x="40"
            y="270"
            textAnchor="start"
            dominantBaseline="central"
            className="select-none text-[11px] font-semibold"
            fill="#66798c"
          >
            D
          </text>
          <text
            x="520"
            y="270"
            textAnchor="end"
            dominantBaseline="central"
            className="select-none text-[11px] font-semibold"
            fill="#66798c"
          >
            G
          </text>

          {/* Center live readout inside the dental arch */}
          <text
            x="280"
            y="224"
            textAnchor="middle"
            className="select-none text-[10.5px] font-medium"
            fill="#66798c"
          >
            Maxillaire (sup.)
          </text>
          <text
            x="280"
            y="316"
            textAnchor="middle"
            className="select-none text-[10.5px] font-medium"
            fill="#66798c"
          >
            Mandibule (inf.)
          </text>

          {hoveredBridgePair ? (
            <>
              <text
                x="280"
                y="260"
                textAnchor="middle"
                dominantBaseline="central"
                className="select-none font-mono text-[13px] font-bold tabular-nums"
                fill="#082a4e"
              >
                {bridgeLinkSet.has(hoveredBridgePair.key)
                  ? `Bridge ${hoveredBridgePair.a} – ${hoveredBridgePair.b}`
                  : `${hoveredBridgePair.a} – ${hoveredBridgePair.b} (unitaire)`}
              </text>
              <text
                x="280"
                y="279"
                textAnchor="middle"
                dominantBaseline="central"
                className="select-none text-[10.5px] font-semibold"
                fill={bridgeLinkSet.has(hoveredBridgePair.key) ? '#059669' : '#b45309'}
              >
                {bridgeLinkSet.has(hoveredBridgePair.key)
                  ? 'Cliquer pour séparer (unitaire)'
                  : 'Cliquer pour créer un bridge'}
              </text>
            </>
          ) : hoveredTooth ? (
            <>
              <text
                x="280"
                y="260"
                textAnchor="middle"
                dominantBaseline="central"
                className="select-none font-mono text-[13.5px] font-bold tabular-nums"
                fill="#082a4e"
              >
                {ctrlPressed && ctrlCopySourceItem
                  ? `Dent ${hoveredTooth.number} · Coller (Ctrl)`
                  : `Dent ${hoveredTooth.number}`}
              </text>
              <text
                x="280"
                y="279"
                textAnchor="middle"
                dominantBaseline="central"
                className="select-none text-[10.5px] font-medium"
                fill={ctrlPressed && ctrlCopySourceItem ? '#0f766e' : '#1f8286'}
              >
                {ctrlPressed && ctrlCopySourceItem
                  ? `« ${ctrlCopySourceItem.name} »`
                  : getWorkById(restorations[hoveredTooth.number])?.name ?? hoveredTooth.label}
              </text>
            </>
          ) : (
            <text
              x="280"
              y="270"
              textAnchor="middle"
              dominantBaseline="central"
              className="select-none text-[11px] font-medium"
              fill="#1f8286"
            >
              {sortedSelection.length === 0
                ? 'Sélectionner des dents'
                : `${sortedSelection.length} ${
                    sortedSelection.length > 1 ? 'dents sélectionnées' : 'dent sélectionnée'
                  }${bridgeGroups.length > 0 ? ` · ${bridgeGroups.length} bridge${bridgeGroups.length > 1 ? 's' : ''}` : ''}`}
            </text>
          )}

          {/* Exocad-style bridge connector bars rendered beneath crowns */}
          {adjacentPairs.map((pair) => {
            if (!bridgeLinkSet.has(pair.key)) return null;
            const toothA = TOOTH_BY_NUMBER.get(pair.a);
            const toothB = TOOTH_BY_NUMBER.get(pair.b);
            if (!toothA || !toothB) return null;
            return (
              <g key={`bridge-bar-${pair.key}`} aria-hidden="true">
                <line
                  x1={toothA.x}
                  y1={toothA.y}
                  x2={toothB.x}
                  y2={toothB.y}
                  stroke="#064e3b"
                  strokeOpacity="0.28"
                  strokeWidth="13.5"
                  strokeLinecap="round"
                />
                <line
                  x1={toothA.x}
                  y1={toothA.y}
                  x2={toothB.x}
                  y2={toothB.y}
                  stroke="#059669"
                  strokeWidth="9"
                  strokeLinecap="round"
                />
              </g>
            );
          })}

          {/* Render Upper & Lower arches */}
          {renderArchTeeth(upperTeeth)}
          {renderArchTeeth(lowerTeeth)}

          {/* Interactive interproximal connector circles between adjacent selected teeth */}
          {adjacentPairs.map((pair) => {
            const toothA = TOOTH_BY_NUMBER.get(pair.a);
            const toothB = TOOTH_BY_NUMBER.get(pair.b);
            if (!toothA || !toothB) return null;
            const mx = (toothA.x + toothB.x) / 2;
            const my = (toothA.y + toothB.y) / 2;
            const angleDeg = (Math.atan2(toothB.y - toothA.y, toothB.x - toothA.x) * 180) / Math.PI;
            const isConnected = bridgeLinkSet.has(pair.key);
            const isHovered = hoveredBridgePair?.key === pair.key;

            return (
              <g
                key={`bridge-toggle-${pair.key}`}
                role="button"
                tabIndex={0}
                aria-pressed={isConnected}
                aria-label={
                  isConnected
                    ? `Séparer le bridge entre les dents ${pair.a} et ${pair.b} (passer en unitaire)`
                    : `Relier les dents ${pair.a} et ${pair.b} en bridge`
                }
                data-testid={`bridge-connector-${pair.key}`}
                onClick={(e) => {
                  e.stopPropagation();
                  handleToggleBridge(pair.a, pair.b);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    e.stopPropagation();
                    handleToggleBridge(pair.a, pair.b);
                  }
                }}
                onMouseEnter={() => setHoveredBridgePair(pair)}
                onMouseLeave={() =>
                  setHoveredBridgePair((cur) => (cur?.key === pair.key ? null : cur))
                }
                onFocus={() => setHoveredBridgePair(pair)}
                onBlur={() =>
                  setHoveredBridgePair((cur) => (cur?.key === pair.key ? null : cur))
                }
                className="cursor-pointer focus:outline-none"
              >
                {/* Invisible comfortable hit area */}
                <circle cx={mx} cy={my} r="11.5" fill="transparent" />

                {/* High-contrast halo ring around connector circle */}
                <circle
                  cx={mx}
                  cy={my}
                  r={isHovered ? 11.2 : 9.6}
                  fill={isConnected ? 'rgba(5, 150, 105, 0.22)' : 'rgba(245, 158, 11, 0.26)'}
                  pointerEvents="none"
                />

                {isConnected ? (
                  <g pointerEvents="none">
                    <circle
                      cx={mx}
                      cy={my}
                      r={isHovered ? 7.8 : 7}
                      fill="#059669"
                      stroke="#ffffff"
                      strokeWidth="1.9"
                    />
                    <line
                      x1={mx - 3}
                      y1={my}
                      x2={mx + 3}
                      y2={my}
                      transform={`rotate(${angleDeg} ${mx} ${my})`}
                      stroke="#ffffff"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </g>
                ) : (
                  <g pointerEvents="none">
                    <circle
                      cx={mx}
                      cy={my}
                      r={isHovered ? 7.6 : 6.8}
                      fill="#f59e0b"
                      stroke="#ffffff"
                      strokeWidth="1.9"
                    />
                    <path
                      d={`M ${mx - 2.8} ${my} H ${mx + 2.8} M ${mx} ${my - 2.8} V ${my + 2.8}`}
                      stroke="#ffffff"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                    />
                  </g>
                )}
              </g>
            );
          })}

          {/* Explanatory arrow callout pointing to the hovered or first adjacent connector */}
          {(() => {
            if (adjacentPairs.length === 0) return null;
            const calloutPair =
              hoveredBridgePair ??
              adjacentPairs.find((p) => !bridgeLinkSet.has(p.key)) ??
              adjacentPairs[0];
            const toothA = TOOTH_BY_NUMBER.get(calloutPair.a);
            const toothB = TOOTH_BY_NUMBER.get(calloutPair.b);
            if (!toothA || !toothB) return null;
            const mx = (toothA.x + toothB.x) / 2;
            const my = (toothA.y + toothB.y) / 2;
            const isConnected = bridgeLinkSet.has(calloutPair.key);
            const g = computeBridgeCalloutGeometry(mx, my, CX, CY);
            const strokeColor = isConnected ? '#059669' : '#d97706';
            const fillColor = isConnected ? '#ecfdf5' : '#fffbeb';
            const borderColor = isConnected ? '#10b981' : '#f59e0b';
            const titleColor = isConnected ? '#065f46' : '#92400e';
            const subColor = isConnected ? '#047857' : '#b45309';

            return (
              <g pointerEvents="none" aria-hidden="true" data-testid="bridge-callout-arrow">
                <line
                  x1={g.startX}
                  y1={g.startY}
                  x2={g.tipX}
                  y2={g.tipY}
                  stroke={strokeColor}
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  markerEnd={`url(#${isConnected ? 'ddl-bridge-arrow-emerald' : 'ddl-bridge-arrow-amber'})`}
                />
                <rect
                  x={g.pillX}
                  y={g.pillY}
                  width={g.pillWidth}
                  height={g.pillHeight}
                  rx="7"
                  fill={fillColor}
                  stroke={borderColor}
                  strokeWidth="1.4"
                />
                <text
                  x={g.textCenterX}
                  y={g.textCenterY - 5.2}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="select-none text-[9.5px] font-bold"
                  fill={titleColor}
                >
                  {isConnected ? 'Bridge actif' : 'Cliquez sur ce cercle'}
                </text>
                <text
                  x={g.textCenterX}
                  y={g.textCenterY + 6.2}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="select-none text-[8.5px] font-medium"
                  fill={subColor}
                >
                  {isConnected ? 'pour passer en unitaire' : 'pour créer un bridge'}
                </text>
              </g>
            );
          })()}

          {/* Compact interior Ctrl-copy hint right after assigning a designation when no bridge callout is shown */}
          {ctrlCopySourceItem && adjacentPairs.length === 0 && (() => {
            const sourceToothObj = ctrlCopySourceTooth
              ? TOOTH_BY_NUMBER.get(ctrlCopySourceTooth)
              : undefined;
            const isUpperSource = sourceToothObj ? sourceToothObj.y <= CY : true;
            const boxY = isUpperSource ? 148 : 352;
            const fill = ctrlPressed ? '#082a4e' : '#eaf7f7';
            const stroke = ctrlPressed ? '#082a4e' : '#1f8286';
            const primaryText = ctrlPressed ? '#ffffff' : '#082a4e';
            const secondaryText = ctrlPressed ? '#5cd0d5' : '#0f766e';
            const keyFill = ctrlPressed ? 'rgba(255,255,255,0.18)' : '#ffffff';
            const keyStroke = ctrlPressed ? 'rgba(255,255,255,0.45)' : '#1f8286';
            return (
              <g pointerEvents="none" aria-hidden="true" data-testid="ctrl-copy-svg-hint">
                <rect
                  x="198"
                  y={boxY}
                  width="164"
                  height="38"
                  rx="8"
                  fill={fill}
                  stroke={stroke}
                  strokeWidth="1.35"
                />
                <rect
                  x="208"
                  y={boxY + 10}
                  width="32"
                  height="18"
                  rx="4"
                  fill={keyFill}
                  stroke={keyStroke}
                  strokeWidth="1.1"
                />
                <text
                  x="224"
                  y={boxY + 19}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="select-none font-mono text-[9.5px] font-bold"
                  fill={primaryText}
                >
                  Ctrl
                </text>
                <text
                  x="299"
                  y={boxY + 13.5}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="select-none text-[9.5px] font-bold"
                  fill={primaryText}
                >
                  {ctrlPressed ? 'Mode copie actif' : 'Maintenez + cliquez'}
                </text>
                <text
                  x="299"
                  y={boxY + 25.5}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="select-none text-[8.5px] font-medium"
                  fill={secondaryText}
                >
                  {ctrlPressed ? 'sur d’autres dents' : 'pour coller la désignation'}
                </text>
              </g>
            );
          })()}
        </svg>

        {/* Quiet dynamic legend */}
        <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 border-t border-[#ebf1f5] pt-2.5 text-[11px] text-[#66798c]">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[#64748b] bg-white" aria-hidden="true" />
            Non sélectionnée
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[#051c35] bg-[#082a4e]" aria-hidden="true" />
            À préciser
          </span>
          {(adjacentPairs.length > 0 || bridgeGroups.length > 0) && (
            <>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="inline-block h-3 w-3 rounded-full border border-white bg-[#f59e0b] ring-1 ring-[#f59e0b]/50"
                  aria-hidden="true"
                />
                Unitaire (cliquer)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="inline-block h-3 w-3 rounded-full border border-white bg-[#059669] ring-1 ring-[#059669]/50"
                  aria-hidden="true"
                />
                Bridge
              </span>
            </>
          )}
          {usedCategoryIds.map((catId) => {
            const cat = CATEGORIES.find((c) => c.id === catId);
            const theme = CATEGORY_THEMES[catId];
            if (!cat) return null;
            return (
              <span key={catId} className="inline-flex items-center gap-1.5">
                <span
                  className="inline-block h-2.5 w-2.5 rounded-sm"
                  style={{ backgroundColor: theme.svgFill }}
                  aria-hidden="true"
                />
                {cat.shortTitle}
              </span>
            );
          })}
        </div>
        <p className="mt-1 text-center text-[10.5px] text-[#8ea0b2]">
          D = Droite / G = Gauche
        </p>
      </div>

      {/* Color-coded Category & Sub-category Icon Picker Panel */}
      <AnimatePresence initial={false}>
        {activeTooth && (
          <motion.div
            key={`tooth-editor-${activeTooth}`}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: PRECISION_EASE }}
            className="mt-3 overflow-hidden rounded-lg border border-[#dce5ec] bg-white shadow-sm"
          >
            {/* Active tooth header */}
            <div className="flex items-start justify-between gap-3 border-b border-[#e5edf2] bg-[#051b31] px-3.5 py-2.5 text-white">
              <div className="flex min-w-0 items-center gap-3">
                {activeRestorationItem?.imageUrl && !brokenImages[activeRestorationItem.id] && (
                  <img
                    src={activeRestorationItem.imageUrl}
                    alt={activeRestorationItem.name}
                    onError={() => markImageBroken(activeRestorationItem.id)}
                    className="h-9 w-9 shrink-0 rounded-md border border-white/20 bg-white object-cover"
                  />
                )}
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold tabular-nums text-[#e5c17b]">
                      DENT {activeTooth}
                    </span>
                    <span className="text-xs text-white/75 truncate">
                      {getToothLabel(activeTooth)}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-white/70 truncate">
                    {activeRestorationItem
                      ? `Sélection actuelle : ${activeRestorationItem.name}`
                      : 'Choisissez une catégorie puis une sous-catégorie ci-dessous'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveTooth(null)}
                aria-label="Fermer la sélection de restauration"
                className="shrink-0 rounded p-1 text-white/70 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="p-3.5">
              {/* Level 1: Category Icons Grid */}
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#4a5d70]">
                  1. Catégories
                </p>
                <div
                  role="tablist"
                  aria-label="Catégories de prothèses"
                  className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4"
                >
                  {CATEGORIES.map((category) => {
                    const theme = CATEGORY_THEMES[category.id];
                    const Icon = theme.icon;
                    const isCurrentCategory = activeCategoryId === category.id;
                    const hasAssignedInCat = activeRestorationItem?.categoryId === category.id;
                    const imgKey = `cat-${category.id}`;
                    const hasValidCatImage = !brokenImages[imgKey];

                    return (
                      <button
                        key={category.id}
                        type="button"
                        role="tab"
                        aria-selected={isCurrentCategory}
                        onClick={() => setActiveCategoryId(category.id)}
                        className="group relative flex flex-col items-center justify-start gap-2 rounded-lg border p-2 text-center transition-all cursor-pointer focus:outline-none focus:ring-2"
                        style={{
                          backgroundColor: isCurrentCategory ? theme.softBgHex : '#ffffff',
                          borderColor: isCurrentCategory ? theme.accentHex : '#dce5ec',
                          boxShadow: isCurrentCategory
                            ? `0 0 0 1px ${theme.accentHex}33`
                            : undefined,
                        }}
                      >
                        {hasAssignedInCat && (
                          <span
                            className="absolute right-2.5 top-2.5 z-10 flex h-4 w-4 items-center justify-center rounded-full text-white shadow-xs"
                            style={{ backgroundColor: theme.accentHex }}
                            aria-hidden="true"
                          >
                            <Check className="h-2.5 w-2.5" />
                          </span>
                        )}
                        <span
                          className="flex h-14 w-full items-center justify-center overflow-hidden rounded-md bg-white transition-transform duration-150 group-hover:scale-[1.02]"
                          style={{
                            border: `1px solid ${isCurrentCategory ? theme.accentHex : theme.borderHex}`,
                          }}
                        >
                          {hasValidCatImage ? (
                            <img
                              src={theme.imageUrl}
                              alt={category.shortTitle}
                              loading="lazy"
                              onError={() => markImageBroken(imgKey)}
                              className={`h-full w-full ${
                                theme.imageFit === 'contain' ? 'object-contain p-1' : 'object-cover'
                              }`}
                            />
                          ) : (
                            <Icon
                              className="h-5 w-5"
                              style={{ color: theme.accentHex }}
                              aria-hidden="true"
                            />
                          )}
                        </span>
                        <span
                          className="text-[11px] font-semibold leading-tight"
                          style={{ color: isCurrentCategory ? theme.accentHex : '#152536' }}
                        >
                          {category.shortTitle}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Level 2: Sub-category Icons Grid (No Prices) */}
              <div className="mt-4 border-t border-[#ebf1f5] pt-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#4a5d70]">
                    2. Sous-catégories —{' '}
                    <span style={{ color: CATEGORY_THEMES[activeCategoryId].accentHex }}>
                      {activeCategoryInfo.title}
                    </span>
                  </p>
                  {activeRestorationItem && (
                    <button
                      type="button"
                      onClick={() => assignRestoration(activeTooth, '')}
                      className="text-[11px] font-medium text-[#66798c] hover:text-red-700 transition-colors cursor-pointer"
                    >
                      Retirer le choix
                    </button>
                  )}
                </div>

                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={activeCategoryId}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.18, ease: PRECISION_EASE }}
                    role="group"
                    aria-label={`Sous-catégories ${activeCategoryInfo.title}`}
                    className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-3"
                  >
                    {activeCategoryItems.map(({ work: item, isOnDemand }, idx) => {
                      const parentTheme = CATEGORY_THEMES[item.categoryId];
                      const SubIcon = getSubCategoryIcon(item);
                      const isSelectedOption = restorations[activeTooth] === item.id;
                      const badgeColor =
                        SUBCATEGORY_BADGE_COLORS[
                          (CATEGORIES.findIndex((c) => c.id === item.categoryId) * 3 + idx) %
                            SUBCATEGORY_BADGE_COLORS.length
                        ];
                      const hasValidImage = Boolean(item.imageUrl && !brokenImages[item.id]);

                      return (
                        <button
                          key={item.id}
                          type="button"
                          aria-pressed={isSelectedOption}
                          onClick={() => assignRestoration(activeTooth, item.id)}
                          className="relative flex items-center gap-2.5 rounded-lg border px-2.5 py-2 text-left transition-all cursor-pointer focus:outline-none focus:ring-2"
                          style={{
                            backgroundColor: isSelectedOption ? parentTheme.softBgHex : '#f9fbfc',
                            borderColor: isSelectedOption ? parentTheme.accentHex : '#dce5ec',
                            boxShadow: isSelectedOption
                              ? `0 0 0 1px ${parentTheme.accentHex}33`
                              : undefined,
                          }}
                        >
                          {hasValidImage ? (
                            <span
                              className="h-10 w-10 shrink-0 overflow-hidden rounded-md bg-white"
                              style={{ border: `1.5px solid ${badgeColor}` }}
                            >
                              <img
                                src={item.imageUrl}
                                alt={item.name}
                                loading="lazy"
                                onError={() => markImageBroken(item.id)}
                                className="h-full w-full object-cover"
                              />
                            </span>
                          ) : (
                            <span
                              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-white transition-transform duration-150"
                              style={{
                                backgroundColor: badgeColor,
                              }}
                              aria-hidden="true"
                            >
                              <SubIcon className="h-4 w-4" />
                            </span>
                          )}
                          <span className="min-w-0 flex-1">
                            <span className="block text-[11px] font-medium leading-snug text-[#152536]">
                              {item.name}
                            </span>
                            {isOnDemand && (
                              <span className="mt-0.5 block text-[10px] font-medium text-[#66798c]">
                                Sur devis
                              </span>
                            )}
                          </span>
                          {isSelectedOption && (
                            <Check
                              className="h-3.5 w-3.5 shrink-0"
                              style={{ color: parentTheme.accentHex }}
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      );
                    })}
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Ctrl-copy guidance immediately shown once a designation is assigned */}
              {activeRestorationItem && (
                <div
                  data-testid="ctrl-copy-editor-hint"
                  className={`mt-3 flex flex-wrap items-center justify-between gap-2 rounded-md border px-2.5 py-2 text-[11px] transition-colors ${
                    ctrlPressed
                      ? 'border-[#082a4e] bg-[#082a4e] text-white'
                      : 'border-[#1f8286]/35 bg-[#f2fbfb] text-[#082a4e]'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5 leading-snug">
                    <Copy
                      className={`h-3.5 w-3.5 shrink-0 ${
                        ctrlPressed ? 'text-[#5cd0d5]' : 'text-[#1f8286]'
                      }`}
                      aria-hidden="true"
                    />
                    <span>
                      Maintenez{' '}
                      <kbd
                        className={`mx-0.5 inline-flex items-center rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none ${
                          ctrlPressed
                            ? 'border-white/35 bg-white/15 text-white'
                            : 'border-[#1f8286]/50 bg-white text-[#082a4e] shadow-[0_1px_0_rgba(8,42,78,0.18)]'
                        }`}
                      >
                        Ctrl
                      </kbd>{' '}
                      enfoncée et cliquez sur d’autres dents pour coller « {activeRestorationItem.name} ».
                    </span>
                  </span>
                </div>
              )}

              {/* Apply-to-all action when multiple teeth are selected */}
              {activeRestorationItem && sortedSelection.length > 1 && (
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#ebf1f5] pt-2.5">
                  <button
                    type="button"
                    onClick={applyActiveRestorationToAll}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1f8286] hover:text-[#082a4e] transition-colors cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      Appliquer « {activeRestorationItem.name} » aux {sortedSelection.length} dents sélectionnées
                    </span>
                  </button>
                  {appliedAllNotice && (
                    <span className="text-[11px] font-medium text-emerald-700">
                      Appliqué à toutes les dents
                    </span>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Selected teeth summary with color-coded category & subcategory icons (no prices) */}
      <div className="mt-3 text-xs">
        {sortedSelection.length === 0 ? (
          <p className="text-[#4a5d70]">Aucune dent sélectionnée</p>
        ) : (
          <div>
            <p className="text-[#4a5d70]">
              <span className="font-medium text-[#082a4e]">
                Dents concernées ({sortedSelection.length}) :{' '}
              </span>
              <span className="font-mono font-semibold tabular-nums text-[#1f8286]">
                {sortedSelection.join(', ')}
              </span>
            </p>
            {bridgeGroups.length > 0 && (
              <p className="mt-1 text-[#4a5d70]" data-testid="bridge-groups-summary">
                <span className="font-medium text-[#082a4e]">
                  Bridge{bridgeGroups.length > 1 ? 's' : ''} :{' '}
                </span>
                <span className="font-mono font-semibold tabular-nums text-[#059669]">
                  {bridgeGroups
                    .map((g) => `${formatBridgeSpan(g)} (${g.length} éléments)`)
                    .join(' · ')}
                </span>
              </p>
            )}

            <ul className="mt-2 divide-y divide-[#e4ecf1] rounded-md border border-[#dce5ec] bg-white">
              {sortedSelection.map((toothNum) => {
                const assignedItem = getWorkById(restorations[toothNum]);
                const theme = assignedItem ? CATEGORY_THEMES[assignedItem.categoryId] : undefined;
                const SubIcon = assignedItem ? getSubCategoryIcon(assignedItem) : undefined;
                const isActive = activeTooth === toothNum;
                const hasAssignedImage = Boolean(
                  assignedItem?.imageUrl && !brokenImages[assignedItem.id]
                );
                return (
                  <li
                    key={toothNum}
                    className={`flex items-center justify-between gap-2 px-3 py-2 transition-colors ${
                      isActive ? 'bg-[#f4fbfb]' : 'hover:bg-[#f8fafc]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => openEditorForTooth(toothNum)}
                      className="flex min-w-0 flex-1 items-center gap-2.5 text-left cursor-pointer"
                    >
                      <span
                        className="inline-flex h-6 w-8 shrink-0 items-center justify-center rounded font-mono text-[11px] font-bold tabular-nums"
                        style={
                          theme
                            ? { backgroundColor: theme.svgFill, color: '#ffffff' }
                            : {
                                backgroundColor: '#f4f7f9',
                                color: '#082a4e',
                                border: '1px solid #dce5ec',
                              }
                        }
                      >
                        {toothNum}
                      </span>
                      <span className="flex min-w-0 flex-1 items-center gap-2 truncate">
                        {assignedItem && SubIcon && theme ? (
                          <>
                            {hasAssignedImage ? (
                              <img
                                src={assignedItem.imageUrl}
                                alt={assignedItem.name}
                                onError={() => markImageBroken(assignedItem.id)}
                                className="h-7 w-7 shrink-0 rounded border bg-white object-cover"
                                style={{ borderColor: theme.borderHex }}
                              />
                            ) : (
                              <span
                                className="flex h-7 w-7 shrink-0 items-center justify-center rounded"
                                style={{
                                  backgroundColor: theme.softBgHex,
                                  color: theme.accentHex,
                                  border: `1px solid ${theme.borderHex}`,
                                }}
                                aria-hidden="true"
                              >
                                <SubIcon className="h-3.5 w-3.5" />
                              </span>
                            )}
                            <span className="truncate font-medium text-[#152536]">
                              {assignedItem.name}
                            </span>
                          </>
                        ) : (
                          <span className="text-[#66798c] italic">
                            Choisir par photo / icône…
                          </span>
                        )}
                      </span>
                      {bridgeSpanByTooth.has(toothNum) ? (
                        <span className="shrink-0 font-mono text-[10px] font-semibold text-[#059669]">
                          Bridge {formatBridgeSpan(bridgeSpanByTooth.get(toothNum)!)}
                        </span>
                      ) : teethWithAdjacentSet.has(toothNum) ? (
                        <span className="shrink-0 text-[10px] font-semibold text-[#b45309]">
                          Unitaire
                        </span>
                      ) : null}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeTooth(toothNum)}
                      aria-label={`Retirer la dent ${toothNum}`}
                      className="shrink-0 rounded p-1 text-[#8ea0b2] hover:bg-red-50 hover:text-red-700 transition-colors cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
