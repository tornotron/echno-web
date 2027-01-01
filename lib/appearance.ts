export const PALETTE_COOKIE = 'echno-palette';

/** `swatches` are the palette's three colours: deep, action, signal. */
export const PALETTES = [
  {
    id: 'blueprint',
    label: 'Blueprint',
    swatches: [
      'bg-[oklch(0.28_0.066_243)]',
      'bg-[oklch(0.49_0.13_250)]',
      'bg-[oklch(0.755_0.172_52)]',
    ],
  },
  {
    id: 'harbour',
    label: 'Harbour',
    swatches: [
      'bg-[oklch(0.29_0.04_212)]',
      'bg-[oklch(0.47_0.068_210)]',
      'bg-[oklch(0.78_0.085_48)]',
    ],
  },
  {
    id: 'sage',
    label: 'Sage',
    swatches: [
      'bg-[oklch(0.29_0.034_162)]',
      'bg-[oklch(0.47_0.062_160)]',
      'bg-[oklch(0.8_0.075_76)]',
    ],
  },
  {
    id: 'dusk',
    label: 'Dusk',
    swatches: [
      'bg-[oklch(0.285_0.044_277)]',
      'bg-[oklch(0.48_0.08_275)]',
      'bg-[oklch(0.8_0.075_62)]',
    ],
  },
  {
    id: 'heather',
    label: 'Heather',
    swatches: [
      'bg-[oklch(0.29_0.036_315)]',
      'bg-[oklch(0.48_0.07_318)]',
      'bg-[oklch(0.81_0.07_66)]',
    ],
  },
  {
    id: 'clay',
    label: 'Clay',
    swatches: [
      'bg-[oklch(0.29_0.022_42)]',
      'bg-[oklch(0.49_0.078_42)]',
      'bg-[oklch(0.82_0.065_85)]',
    ],
  },
  {
    id: 'slate',
    label: 'Slate',
    swatches: [
      'bg-[oklch(0.29_0.016_252)]',
      'bg-[oklch(0.45_0.034_252)]',
      'bg-[oklch(0.8_0.07_80)]',
    ],
  },
] as const;

export type Palette = (typeof PALETTES)[number]['id'];

export function resolvePalette(value?: string): Palette {
  return PALETTES.find(({ id }) => id === value)?.id ?? 'blueprint';
}
