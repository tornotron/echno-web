import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/shadcn/button';
import { Card } from '@/components/shadcn/card';
import { Label } from '@/components/shadcn/label';
import { cn } from '@/lib/utils/index';

interface FilterBarProps {
  /** {@link FilterField}s, in the order a reader narrows the list. */
  children: ReactNode;
  /** What the filters leave, for example "24 observations". */
  summary?: ReactNode;
  /** Offered only while a filter is set. */
  onClear?: () => void;
  /** Names the group for screen readers. */
  label?: string;
  className?: string;
}

/**
 * The card that holds a list's filters. Every list places it between its
 * headline figures and its rows, so filters never float on the page.
 */
export function FilterBar({
  children,
  summary,
  onClear,
  label = 'Filters',
  className,
}: FilterBarProps) {
  return (
    <Card
      role="group"
      aria-label={label}
      data-testid="filter-bar"
      className={cn(
        'flex-row flex-wrap items-end gap-x-4 gap-y-3 p-4 sm:px-5',
        className
      )}
    >
      {children}
      {(summary || onClear) && (
        <div className="flex min-h-9 w-full items-center gap-3 sm:ml-auto sm:w-auto">
          {onClear && (
            <Button type="button" variant="ghost" size="sm" onClick={onClear}>
              <X className="h-4 w-4" />
              Clear filters
            </Button>
          )}
          {summary && (
            <span className="text-muted-foreground ml-auto text-sm tabular-nums">
              {summary}
            </span>
          )}
        </div>
      )}
    </Card>
  );
}

/** One labelled filter: full width on a phone, its own width beside others. */
export function FilterField({
  label,
  htmlFor,
  children,
  className,
}: {
  label: string;
  htmlFor?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('w-full min-w-0 space-y-1.5 sm:w-44', className)}>
      <Label htmlFor={htmlFor} className="text-muted-foreground text-xs">
        {label}
      </Label>
      {children}
    </div>
  );
}
