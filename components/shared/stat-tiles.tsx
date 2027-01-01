import type { LucideIcon } from 'lucide-react';
import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';

import { cn } from '@/lib/utils/index';

export type StatTone =
  'neutral' | 'red' | 'amber' | 'green' | 'blue' | 'violet';

/** Only red and amber colour the figure itself: those two ask for a look. */
const toneClasses: Record<
  StatTone,
  { wash: string; value: string; icon: string; bar: string }
> = {
  neutral: {
    wash: 'from-primary/8',
    value: '',
    icon: 'bg-accent text-accent-foreground',
    bar: 'bg-primary',
  },
  red: {
    wash: 'from-red-500/12',
    value: 'text-red-700 dark:text-red-400',
    icon: 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300',
    bar: 'bg-red-500',
  },
  amber: {
    wash: 'from-amber-500/12',
    value: 'text-amber-700 dark:text-amber-400',
    icon: 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300',
    bar: 'bg-amber-500',
  },
  green: {
    wash: 'from-green-500/12',
    value: '',
    icon: 'bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-300',
    bar: 'bg-green-500',
  },
  blue: {
    wash: 'from-blue-500/12',
    value: '',
    icon: 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300',
    bar: 'bg-blue-500',
  },
  violet: {
    wash: 'from-violet-500/12',
    value: '',
    icon: 'bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300',
    bar: 'bg-violet-500',
  },
};

/**
 * The figure's size from its length and the tile's width, so a long amount
 * stays on one line down to the smallest size that still reads.
 */
const figureSize = (value: ReactNode) => {
  const length =
    typeof value === 'string' || typeof value === 'number'
      ? String(value).length
      : 0;
  return `clamp(0.8rem, ${Math.min(14, 145 / Math.max(1, length))}cqi, 1.75rem)`;
};

interface StatTileProps {
  label: string;
  value: ReactNode;
  icon?: LucideIcon;
  tone?: StatTone;
  /** Smaller text under the value, for example "of 31 checks". */
  hint?: ReactNode;
  /** This figure as a percentage of the whole, drawn as a thin bar. */
  share?: number;
  /** Makes the tile a link to the list behind the number. */
  href?: string;
  /** Makes the tile a button, for example to jump to a section or a tab. */
  onClick?: () => void;
  className?: string;
}

/**
 * One headline number of a record: what passed, what failed, what is still
 * open. A row of these sits right under the page header so the result of a
 * record reads in one look.
 */
export function StatTile({
  label,
  value,
  icon: Icon,
  tone = 'neutral',
  hint,
  share,
  href,
  onClick,
  className,
}: StatTileProps) {
  const classes = toneClasses[tone];
  /* None overdue is good news, not a warning. */
  const isZero =
    value === 0 ||
    (typeof value === 'string' && /^₹?0(\.0+)?[a-z%]*$/i.test(value));
  const interactive = Boolean(href || onClick);
  const body = (
    <>
      <div className="flex items-center gap-2.5">
        {Icon && (
          <span
            className={cn(
              'grid size-9 shrink-0 place-items-center rounded-lg',
              classes.icon
            )}
          >
            <Icon aria-hidden="true" className="size-[1.125rem]" />
          </span>
        )}
        <span className="text-sm leading-snug font-medium">{label}</span>
        {interactive && (
          <ChevronRight
            aria-hidden="true"
            className="text-muted-foreground ml-auto size-4 shrink-0"
          />
        )}
      </div>
      <div className="pt-4">
        {/* Sized to the tile, so a long amount shrinks instead of being cut. */}
        <div
          className={cn(
            'leading-tight font-bold tracking-tight [overflow-wrap:anywhere] tabular-nums',
            !isZero && classes.value
          )}
          style={{ fontSize: figureSize(value) }}
        >
          {value}
        </div>
        {hint && (
          <div className="text-muted-foreground mt-1 text-xs leading-snug">
            {hint}
          </div>
        )}
        {share !== undefined && (
          <div
            aria-hidden="true"
            className="bg-muted mt-3 h-1 overflow-hidden rounded-full"
          >
            <div
              className={cn('h-full rounded-full', classes.bar)}
              style={{ width: `${Math.min(100, Math.max(0, share))}%` }}
            />
          </div>
        )}
      </div>
    </>
  );
  const tileClass = cn(
    'bg-card text-card-foreground @container flex min-w-0 flex-col rounded-xl border bg-linear-to-bl to-transparent to-60% p-4 text-left shadow-sm sm:p-5',
    classes.wash,
    interactive &&
      'hover:border-primary/50 focus-visible:ring-ring transition-[box-shadow,border-color] duration-200 hover:shadow-md focus-visible:ring-2 focus-visible:outline-none',
    className
  );
  if (href) {
    return (
      <Link href={href} className={tileClass}>
        {body}
      </Link>
    );
  }
  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={cn(tileClass, 'w-full')}
      >
        {body}
      </button>
    );
  }
  return <div className={tileClass}>{body}</div>;
}

/**
 * A row of {@link StatTile}s: two per line on a phone, then as many as fit,
 * always filling the width.
 */
export function StatTileGrid({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      data-testid="stat-tiles"
      className={cn(
        'grid grid-cols-2 gap-4 sm:grid-cols-[repeat(auto-fit,minmax(10.5rem,1fr))]',
        className
      )}
    >
      {children}
    </div>
  );
}

/** `part` as a percentage of `whole`, or nothing when there is no whole. */
export const shareOf = (part: number, whole: number) =>
  whole > 0 ? (part / whole) * 100 : undefined;
