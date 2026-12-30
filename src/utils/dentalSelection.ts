export interface ToothCopyState {
  selectedTeeth: string[];
  restorations: Record<string, string>;
  activeTooth: string | null;
}

export interface ToothCopyParams extends ToothCopyState {
  clickedTooth: string;
  ctrlPressed: boolean;
  sourceWorkId?: string;
  sortTeeth: (teeth: string[]) => string[];
}

export interface ToothCopyResult extends ToothCopyState {
  copied: boolean;
  copiedWorkId?: string;
  /** True when the tooth should be deselected via normal toggle logic */
  shouldRemove?: boolean;
  /** True when the editor should open for the clicked tooth via normal toggle logic */
  shouldOpenEditor?: boolean;
}

/**
 * Pure transition helper for clicking a tooth on the interactive dental chart.
 * When Control is held down and a source restoration is known, clicking any
 * tooth selects it (if not already selected) and copies that restoration onto it.
 */
export function resolveToothClick({
  selectedTeeth,
  restorations,
  activeTooth,
  clickedTooth,
  ctrlPressed,
  sourceWorkId,
  sortTeeth,
}: ToothCopyParams): ToothCopyResult {
  const alreadySelected = selectedTeeth.includes(clickedTooth);

  if (ctrlPressed && sourceWorkId) {
    const nextSelected = alreadySelected
      ? selectedTeeth
      : sortTeeth([...selectedTeeth, clickedTooth]);
    const nextRestorations: Record<string, string> = {
      ...restorations,
      [clickedTooth]: sourceWorkId,
    };
    return {
      selectedTeeth: nextSelected,
      restorations: nextRestorations,
      activeTooth: clickedTooth,
      copied: true,
      copiedWorkId: sourceWorkId,
    };
  }

  if (alreadySelected) {
    return {
      selectedTeeth,
      restorations,
      activeTooth,
      copied: false,
      shouldRemove: true,
    };
  }

  return {
    selectedTeeth: sortTeeth([...selectedTeeth, clickedTooth]),
    restorations,
    activeTooth: clickedTooth,
    copied: false,
    shouldOpenEditor: true,
  };
}

export type ArchDentitionMode = 'adulte' | 'temporaire';

export const ARCH_SEQUENCES = {
  adultUpper: ['18', '17', '16', '15', '14', '13', '12', '11', '21', '22', '23', '24', '25', '26', '27', '28'],
  adultLower: ['48', '47', '46', '45', '44', '43', '42', '41', '31', '32', '33', '34', '35', '36', '37', '38'],
  childUpper: ['55', '54', '53', '52', '51', '61', '62', '63', '64', '65'],
  childLower: ['85', '84', '83', '82', '81', '71', '72', '73', '74', '75'],
} as const;

const ALL_ARCH_SEQUENCES: ReadonlyArray<readonly string[]> = [
  ARCH_SEQUENCES.adultUpper,
  ARCH_SEQUENCES.adultLower,
  ARCH_SEQUENCES.childUpper,
  ARCH_SEQUENCES.childLower,
];

const ADJACENT_CANONICAL_KEYS = new Map<string, [string, string]>();

for (const seq of ALL_ARCH_SEQUENCES) {
  for (let i = 0; i < seq.length - 1; i += 1) {
    const a = seq[i];
    const b = seq[i + 1];
    ADJACENT_CANONICAL_KEYS.set(`${a}-${b}`, [a, b]);
    ADJACENT_CANONICAL_KEYS.set(`${b}-${a}`, [a, b]);
  }
}

/**
 * Returns the canonical arch-ordered bridge link key (e.g. "14-15", "11-21", "41-31")
 * if the two teeth are directly adjacent on the same arch, otherwise null.
 */
export function makeBridgeKey(a: string, b: string): string | null {
  const pair = ADJACENT_CANONICAL_KEYS.get(`${a}-${b}`);
  if (!pair) return null;
  return `${pair[0]}-${pair[1]}`;
}

export interface AdjacentToothPair {
  a: string;
  b: string;
  key: string;
}

/**
 * Lists all adjacent tooth pairs along the arches for the given dentition mode
 * where both teeth are currently selected.
 */
export function getAdjacentSelectedPairs(
  selectedTeeth: string[],
  mode?: ArchDentitionMode
): AdjacentToothPair[] {
  const selectedSet = new Set(selectedTeeth);
  const arches: ReadonlyArray<readonly string[]> =
    mode === 'adulte'
      ? [ARCH_SEQUENCES.adultUpper, ARCH_SEQUENCES.adultLower]
      : mode === 'temporaire'
        ? [ARCH_SEQUENCES.childUpper, ARCH_SEQUENCES.childLower]
        : ALL_ARCH_SEQUENCES;

  const pairs: AdjacentToothPair[] = [];
  for (const seq of arches) {
    for (let i = 0; i < seq.length - 1; i += 1) {
      const a = seq[i];
      const b = seq[i + 1];
      if (selectedSet.has(a) && selectedSet.has(b)) {
        pairs.push({ a, b, key: `${a}-${b}` });
      }
    }
  }
  return pairs;
}

/**
 * Toggles a bridge connector link between two adjacent teeth.
 */
export function toggleBridgeLink(links: string[], a: string, b: string): string[] {
  const key = makeBridgeKey(a, b);
  if (!key) return links;
  if (links.includes(key)) {
    return links.filter((item) => item !== key);
  }
  return [...links, key];
}

/**
 * Keeps only valid adjacent bridge links whose both teeth remain selected.
 */
export function pruneBridgeLinks(links: string[], selectedTeeth: string[]): string[] {
  const selectedSet = new Set(selectedTeeth);
  const seen = new Set<string>();
  const kept: string[] = [];

  for (const raw of links) {
    const parts = raw.split('-');
    if (parts.length !== 2) continue;
    const canonical = makeBridgeKey(parts[0], parts[1]);
    if (!canonical || seen.has(canonical)) continue;
    const [a, b] = canonical.split('-');
    if (selectedSet.has(a) && selectedSet.has(b)) {
      seen.add(canonical);
      kept.push(canonical);
    }
  }
  return kept;
}

/**
 * Computes contiguous ordered bridge spans (length >= 2) along each arch
 * from the active bridge link keys.
 */
export function computeBridgeGroups(selectedTeeth: string[], links: string[]): string[][] {
  const validLinks = new Set(pruneBridgeLinks(links, selectedTeeth));
  if (validLinks.size === 0) return [];

  const groups: string[][] = [];
  for (const seq of ALL_ARCH_SEQUENCES) {
    let current: string[] = [];
    for (let i = 0; i < seq.length - 1; i += 1) {
      const a = seq[i];
      const b = seq[i + 1];
      if (validLinks.has(`${a}-${b}`)) {
        if (current.length === 0) {
          current = [a, b];
        } else {
          current.push(b);
        }
      } else if (current.length > 0) {
        groups.push(current);
        current = [];
      }
    }
    if (current.length > 0) {
      groups.push(current);
    }
  }
  return groups;
}

export function formatBridgeSpan(group: string[]): string {
  if (group.length === 0) return '';
  return group.join('–');
}

export interface BridgeCalloutGeometry {
  tipX: number;
  tipY: number;
  startX: number;
  startY: number;
  pillX: number;
  pillY: number;
  pillWidth: number;
  pillHeight: number;
  textCenterX: number;
  textCenterY: number;
}

/**
 * Computes an inward-pointing SVG arrow and compact explanatory callout pill
 * aimed at a bridge connector midpoint while keeping clear of the center arch labels.
 */
export function computeBridgeCalloutGeometry(
  mx: number,
  my: number,
  cx = 280,
  cy = 270
): BridgeCalloutGeometry {
  const pillWidth = 126;
  const pillHeight = 34;
  const hw = pillWidth / 2;
  const hh = pillHeight / 2;

  const isUpper = my <= cy;

  // Position pill cleanly inside the interior white arch away from crowns & center labels
  let pillCx = cx;
  if (Math.abs(mx - cx) > 36) {
    if (mx < cx) {
      pillCx = Math.min(cx - 10, Math.max(mx + hw + 28, cx - 22));
    } else {
      pillCx = Math.max(cx + 10, Math.min(mx - hw - 28, cx + 22));
    }
  }

  let pillCy: number;
  if (isUpper) {
    const preferred = my < 118 ? my + 60 : Math.min(192, Math.max(146, my + 12));
    pillCy = Math.max(132, Math.min(192, preferred));
  } else {
    const preferred = my > 422 ? my - 60 : Math.max(348, Math.min(394, my - 12));
    pillCy = Math.max(348, Math.min(408, preferred));
  }

  // Unit vector from pill center toward connector midpoint
  const toMx = mx - pillCx;
  const toMy = my - pillCy;
  const toLen = Math.hypot(toMx, toMy) || 1;
  const dirX = toMx / toLen;
  const dirY = toMy / toLen;

  // Arrow tip sits cleanly just outside the connector circle
  const tipX = mx - dirX * 11;
  const tipY = my - dirY * 11;

  // Anchor arrow start to the edge of the pill facing the connector circle
  const scaleX = dirX !== 0 ? hw / Math.abs(dirX) : Number.POSITIVE_INFINITY;
  const scaleY = dirY !== 0 ? hh / Math.abs(dirY) : Number.POSITIVE_INFINITY;
  const t = Math.min(scaleX, scaleY);
  const startX = pillCx + dirX * t;
  const startY = pillCy + dirY * t;

  return {
    tipX,
    tipY,
    startX,
    startY,
    pillX: pillCx - hw,
    pillY: pillCy - hh,
    pillWidth,
    pillHeight,
    textCenterX: pillCx,
    textCenterY: pillCy,
  };
}


