import type { LucideIcon } from 'lucide-react';
import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';

import { cn } from '@/lib/utils/index';

export type StatTone =
  | 'neutral'
  | 'red'
  | 'amber'
  | 'green'
  | 'blue'
  | 'violet';

const toneClasses: Record<
  StatTone,
  { tile: string; value: string; icon: string }
> = {
  neutral: {
    tile: 'border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900',
    value: 'text-zinc-900 dark:text-zinc-100',
    icon: 'text-zinc-500',
  },
  red: {
    tile: 'border-red-200 bg-red-50 dark:border-red-900 dark:bg-red-950/40',
    value: 'text-red-700 dark:text-red-400',
    icon: 'text-red-600',
  },
  amber: {
    tile: 'border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/40',
    value: 'text-amber-700 dark:text-amber-400',
    icon: 'text-amber-600',
  },
  green: {
    tile: 'border-green-200 bg-green-50 dark:border-green-900 dark:bg-green-950/40',
    value: 'text-green-700 dark:text-green-400',
    icon: 'text-green-600',
  },
  blue: {
    tile: 'border-blue-200 bg-blue-50 dark:border-blue-900 dark:bg-blue-950/40',
    value: 'text-blue-700 dark:text-blue-400',
    icon: 'text-blue-600',
  },
  violet: {
    tile: 'border-violet-200 bg-violet-50 dark:border-violet-900 dark:bg-violet-950/40',
    value: 'text-violet-700 dark:text-violet-400',
    icon: 'text-violet-600',
  },
};

interface StatTileProps {
  label: string;
  value: ReactNode;
  icon?: LucideIcon;
  tone?: StatTone;
  /** Smaller text under the value, for example "of 31 checks". */
  hint?: ReactNode;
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
  href,
  onClick,
  className,
}: StatTileProps) {
  const classes = toneClasses[tone];
  const interactive = Boolean(href || onClick);
  const body = (
    <>
      <div className="flex items-center gap-2 text-sm font-medium text-zinc-700 dark:text-zinc-300">
        {Icon && <Icon className={cn('h-4 w-4 shrink-0', classes.icon)} />}
        <span className="truncate">{label}</span>
      </div>
      <div className="mt-2 flex items-end justify-between gap-2">
        <div className="min-w-0">
          <div
            className={cn(
              'truncate text-2xl font-bold tabular-nums',
              classes.value
            )}
          >
            {value}
          </div>
          {hint && (
            <div className="truncate text-xs text-zinc-600 dark:text-zinc-400">
              {hint}
            </div>
          )}
        </div>
        {interactive && (
          <ChevronRight className="mb-1 h-4 w-4 shrink-0 text-zinc-400" />
        )}
      </div>
    </>
  );
  const tileClass = cn(
    'block min-w-0 rounded-lg border p-3 text-left sm:p-4',
    classes.tile,
    interactive &&
      'transition-shadow hover:shadow-md focus-visible:ring-2 focus-visible:outline-none',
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

/** Responsive row of {@link StatTile}s: two per line on a phone. */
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
        'grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6',
        className
      )}
    >
      {children}
    </div>
  );
}
