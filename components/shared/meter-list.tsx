import Link from 'next/link';
import type { ReactNode } from 'react';
import { Card } from '@/components/shadcn/card';
import { cn } from '@/lib/utils/index';

export interface MeterRow {
  key: string | number;
  label: string;
  /** Length of the bar, 0 to 100. */
  percent: number;
  /** The figure as it reads, for example "81%". */
  value: string;
  href?: string;
}

/** A ranked list with a bar per row, readable without a legend. */
export function MeterList({
  title,
  description,
  rows,
  empty = 'No data',
  className,
}: {
  title: string;
  description?: string;
  rows: MeterRow[];
  empty?: ReactNode;
  className?: string;
}) {
  return (
    <Card className={cn('gap-0 p-5', className)}>
      <h2 className="text-sm font-semibold">{title}</h2>
      {description && (
        <p className="text-muted-foreground mt-0.5 text-xs">{description}</p>
      )}
      {rows.length === 0 ? (
        <div className="text-muted-foreground py-8 text-center text-sm">
          {empty}
        </div>
      ) : (
        <ul className="mt-4 space-y-4">
          {rows.map((row) => (
            <li key={row.key}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                {row.href ? (
                  <Link
                    href={row.href}
                    className="hover:text-primary truncate hover:underline"
                  >
                    {row.label}
                  </Link>
                ) : (
                  <span className="truncate">{row.label}</span>
                )}
                <span className="shrink-0 font-medium tabular-nums">
                  {row.value}
                </span>
              </div>
              <div
                aria-hidden="true"
                className="bg-muted shadow-well mt-1.5 h-2 overflow-hidden rounded-full"
              >
                <div
                  className="bg-primary h-full rounded-full"
                  style={{
                    width: `${Math.min(100, Math.max(0, row.percent))}%`,
                  }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

interface NamedFigure {
  name?: string;
  metric?: string;
  value: number;
}

const nameOf = (figure: NamedFigure) => figure.name ?? figure.metric ?? '';

/** Counts as rows, each bar measured against the largest. */
export function countRows(figures: NamedFigure[]): MeterRow[] {
  const largest = Math.max(1, ...figures.map((f) => f.value));
  return figures.map((f, i) => ({
    key: `${nameOf(f)}-${i}`,
    label: nameOf(f),
    percent: (f.value / largest) * 100,
    value: String(f.value),
  }));
}

/** Percentages as rows, each bar measured against 100. */
export function percentRows(figures: NamedFigure[]): MeterRow[] {
  return figures.map((f, i) => ({
    key: `${nameOf(f)}-${i}`,
    label: nameOf(f),
    percent: f.value,
    value: `${Math.round(f.value)}%`,
  }));
}
