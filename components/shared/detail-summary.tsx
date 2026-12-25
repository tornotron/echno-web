import type { LucideIcon } from 'lucide-react';
import { ChevronDown, Info } from 'lucide-react';
import type { ReactNode } from 'react';

import { Card } from '@/components/shadcn/card';
import { cn } from '@/lib/utils/index';

/**
 * A short fact shown on the closed details strip, such as the inspector or
 * the scheduled date. Empty values are skipped so the strip never shows a
 * label with nothing after it.
 */
export interface DetailFact {
  label: string;
  value: ReactNode;
}

interface DetailSummaryProps {
  /** Heading of the strip, for example "Inspection details". */
  title?: string;
  /** Key facts shown inline while the strip is closed. */
  facts?: DetailFact[];
  /** The full record, shown when the strip is opened. */
  children: ReactNode;
  defaultOpen?: boolean;
  className?: string;
  'data-testid'?: string;
}

function hasValue(value: ReactNode): boolean {
  return (
    value !== null && value !== undefined && value !== false && value !== ''
  );
}

/**
 * The record's reference data (who, where, when, references) folded into one
 * line under the page header. A detail screen leads with its results; the
 * reference data stays one click away instead of filling the first screen.
 */
export function DetailSummary({
  title = 'Details',
  facts = [],
  children,
  defaultOpen = false,
  className,
  'data-testid': testId = 'detail-summary',
}: DetailSummaryProps) {
  const shown = facts.filter((fact) => hasValue(fact.value));
  return (
    <Card className={cn('gap-0 py-0', className)}>
      <details
        data-testid={testId}
        className="group"
        open={defaultOpen || undefined}
      >
        <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 sm:px-6 [&::-webkit-details-marker]:hidden">
          <Info className="h-4 w-4 shrink-0 text-zinc-500" />
          <span className="shrink-0 font-semibold text-zinc-900 dark:text-zinc-100">
            {title}
          </span>
          {shown.length > 0 && (
            <span className="hidden min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-1 text-sm text-zinc-600 group-open:hidden md:flex dark:text-zinc-400">
              {shown.map((fact) => (
                <span key={fact.label} className="truncate">
                  <span className="text-zinc-500">{fact.label}:</span>{' '}
                  <span className="text-zinc-800 dark:text-zinc-200">
                    {fact.value}
                  </span>
                </span>
              ))}
            </span>
          )}
          <ChevronDown className="ml-auto h-4 w-4 shrink-0 text-zinc-500 transition-transform group-open:rotate-180" />
        </summary>
        <div className="border-t px-4 py-4 sm:px-6">{children}</div>
      </details>
    </Card>
  );
}

/** Grid for the fields inside an opened {@link DetailSummary}. */
export function DetailFieldGrid({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <dl
      className={cn(
        'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3',
        className
      )}
    >
      {children}
    </dl>
  );
}

/** One labelled value inside a {@link DetailFieldGrid}. */
export function DetailField({
  label,
  icon: Icon,
  children,
  className,
}: {
  label: string;
  icon?: LucideIcon;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex min-w-0 items-start gap-3', className)}>
      {Icon && <Icon className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" />}
      <div className="min-w-0">
        <dt className="text-sm text-zinc-600 dark:text-zinc-400">{label}</dt>
        <dd className="font-medium break-words text-zinc-900 dark:text-zinc-100">
          {children}
        </dd>
      </div>
    </div>
  );
}
