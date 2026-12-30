export type ComparisonView = 'actual' | 'bim' | 'combined';

export interface FrameOptions {
  view: ComparisonView;
  /** Reduced motion: no sway, pulse or easing, and redraw only on change. */
  still: boolean;
}

export interface RoverSceneHandle {
  draw: (p: number, time: number, options: FrameOptions) => void;
}
