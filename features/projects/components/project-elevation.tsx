import { useId } from 'react';
import { ProjectType } from '@tornotron/echno-core/project/types';
import { cn } from '@/lib/utils/index';

const WIDTH = 320;
const GROUND = 112;

const box = (x: number, top: number, w: number, bottom = GROUND) =>
  `M${x} ${bottom}V${top}h${w}V${bottom}z`;

/** A block of small windows: columns by rows from a top-left corner. */
const windows = (x: number, y: number, cols: number, rows: number) => {
  let d = '';
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) d += `M${x + c * 10} ${y + r * 11}v5`;
  return d;
};

/** Floor lines across a façade. */
const floors = (x: number, y: number, w: number, count: number, gap = 8) =>
  Array.from({ length: count }, (_, i) => `M${x} ${y + i * gap}h${w}`).join('');

interface Drawing {
  /** The building's outline. */
  mass: string;
  /** Windows, floors and doors drawn over it. */
  detail: string;
  /** Highest point, where the build reaches 100%. */
  top: number;
}

const DRAWINGS: Record<ProjectType, Drawing> = {
  [ProjectType.RESIDENTIAL]: {
    mass: box(86, 46, 42) + box(134, 20, 50) + box(190, 58, 44),
    detail:
      windows(97, 55, 3, 5) + windows(144, 30, 4, 7) + windows(202, 67, 3, 4),
    top: 20,
  },
  [ProjectType.COMMERCIAL]: {
    mass:
      box(82, 62, 42) +
      `M130 ${GROUND}V30L186 16V${GROUND}z` +
      box(192, 48, 46),
    detail:
      floors(88, 71, 30, 5) + floors(137, 38, 42, 9) + floors(198, 57, 34, 6),
    top: 16,
  },
  [ProjectType.INDUSTRIAL]: {
    mass:
      `M66 ${GROUND}V68L104 46V68L142 46V68L180 46V${GROUND}z` +
      box(190, 24, 14) +
      box(210, 38, 14) +
      box(230, 76, 30),
    detail: 'M78 82h16M104 82h16M130 82h16M156 82h12M190 34h14M210 48h14',
    top: 24,
  },
  [ProjectType.INFRASTRUCTURE]: {
    mass: 'M12 82H308V91H12z' + box(98, 16, 9) + box(213, 16, 9),
    detail: '',
    top: 16,
  },
  [ProjectType.INSTITUTIONAL]: {
    mass:
      'M88 50L160 18L232 50V58H88z' +
      [98, 124, 150, 176, 202].map((x) => box(x, 62, 18, 100)).join('') +
      `M82 ${GROUND}V103H238V${GROUND}z`,
    detail: 'M154 42h12',
    top: 18,
  },
  [ProjectType.MIXED_USE]: {
    mass: box(74, 78, 172) + box(94, 42, 46) + box(176, 18, 48),
    detail:
      windows(105, 50, 3, 2) +
      windows(186, 27, 4, 4) +
      'M86 90h28M122 90h28M158 90h28M194 90h28',
    top: 18,
  },
  [ProjectType.OTHER]: {
    mass:
      `M70 ${GROUND}V74L108 46L146 74V${GROUND}z` +
      `M152 ${GROUND}V62L198 26L244 62V${GROUND}z`,
    detail: windows(98, 80, 3, 2) + windows(179, 64, 5, 3),
    top: 26,
  },
};

/** Stay cables of the bridge, which are lines and never filled. */
const CABLES = [102.5, 217.5]
  .flatMap((x) =>
    [22, 44, 66, 88].flatMap((reach, i) => [
      `M${x} ${20 + i * 2}L${Math.max(12, x - reach)} 82`,
      `M${x} ${20 + i * 2}L${Math.min(308, x + reach)} 82`,
    ])
  )
  .join('');

/**
 * A line drawing of the project's kind of building, filled from the ground up
 * to its progress. Decorative: the card states the percentage in text.
 */
export function ProjectElevation({
  type,
  progress,
  className,
}: {
  type?: ProjectType;
  progress: number;
  className?: string;
}) {
  const clip = useId();
  const kind = type ?? ProjectType.OTHER;
  const { mass, detail, top } = DRAWINGS[kind];
  const built = ((GROUND - top) * Math.min(100, Math.max(0, progress))) / 100;

  return (
    <svg
      viewBox={`0 0 ${WIDTH} 120`}
      preserveAspectRatio="xMidYMax meet"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      className={cn('pointer-events-none', className)}
    >
      <clipPath id={clip}>
        <rect x="0" y={GROUND - built} width={WIDTH} height={built} />
      </clipPath>

      {/* Planned */}
      <path d={mass} strokeOpacity="0.5" strokeDasharray="3 3" />
      <path d={detail} strokeOpacity="0.3" strokeWidth="2" />
      {kind === ProjectType.INFRASTRUCTURE && (
        <path d={CABLES} strokeOpacity="0.4" />
      )}

      {/* Built */}
      <g clipPath={`url(#${clip})`}>
        <path d={mass} className="fill-current" stroke="none" />
        <path d={detail} className="stroke-card" strokeWidth="2" />
      </g>

      <path d={`M0 ${GROUND + 0.5}H${WIDTH}`} strokeOpacity="0.5" />
    </svg>
  );
}
