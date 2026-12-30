/**
 * The scroll timeline of the rover journey. Every value is a position along the
 * page, from 0 (top) to 1 (bottom). Nothing here imports three, so the page and
 * its fallback can use it without loading the 3D bundle.
 */
export const clamp = (x: number, min = 0, max = 1) =>
  Math.min(max, Math.max(min, x));

/** Smoothstep between `a` and `b`. */
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Fades in after `a` and out before `b`, over `fade` of the timeline. */
export const inWindow = (
  p: number,
  a: number,
  b: number,
  fade = 0.01
): number => Math.min(smooth(a, a + fade, p), 1 - smooth(b - fade, b, p));

export interface Sequence {
  name: string;
  from: number;
  to: number;
  /** Where the header button and the reduced-motion frame land. */
  jump: number;
}

export const SEQUENCES: readonly Sequence[] = [
  { name: 'Site entry', from: 0, to: 0.15, jump: 0 },
  { name: 'Spatial scanning', from: 0.15, to: 0.32, jump: 0.27 },
  { name: 'BIM comparison', from: 0.32, to: 0.48, jump: 0.42 },
  { name: 'Progress', from: 0.48, to: 0.64, jump: 0.59 },
  { name: 'Quality inspection', from: 0.64, to: 0.78, jump: 0.74 },
  { name: 'Issues and NCR', from: 0.78, to: 0.89, jump: 0.86 },
  { name: 'Platform', from: 0.89, to: 1, jump: 0.985 },
];

export const PLATFORM_END = 0.985;

export const sequenceAt = (p: number) => {
  let index = 0;
  for (const [i, sequence] of SEQUENCES.entries()) {
    if (p >= sequence.from) index = i;
  }
  return index;
};

// Start of each stretch of the page, and the single frame shown for it.
const STILLS: readonly (readonly [number, number])[] = [
  [0, 0],
  [0.036, 0.05],
  [0.07, 0.1],
  [0.152, 0.305],
  [0.32, 0.43],
  [0.48, 0.6],
  [0.64, 0.76],
  [0.78, 0.86],
  [0.89, 0.95],
  [0.962, 1],
];

/** The fixed frame shown at `p` when the visitor asks for reduced motion. */
export const stillFrame = (p: number) => {
  let frame = 0;
  for (const [from, still] of STILLS) {
    if (p >= from) frame = still;
  }
  return frame;
};

export const NCR_STATUS = [
  'Open',
  'Assigned',
  'Corrective action',
  'Awaiting verification',
  'Closed',
] as const;

/** State of the sample inspection and NCR records at `p`. */
export const recordsAt = (p: number) => ({
  checks: [0, 1, 2, 3].filter((i) => p > 0.712 + i * 0.008).length,
  flagged: p > 0.745,
  step: Math.min(4, Math.floor(clamp((p - 0.81) / 0.07) * 5)),
});
