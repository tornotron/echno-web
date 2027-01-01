'use client';

import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { CircleAlert, Inbox } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/shadcn/card';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/shadcn/empty';
import { Skeleton } from '@/components/shadcn/skeleton';
import { cn } from '@/lib/utils/index';
import type { BreakdownItem } from '../lib/dashboard-metrics';

export function HeadlineMetric({
  label,
  icon: Icon,
  value,
  note,
  loading,
  failed,
  testId,
  tone = 'plain',
  className,
}: {
  label: string;
  icon: LucideIcon;
  value: ReactNode;
  note: ReactNode;
  loading?: boolean;
  failed?: boolean;
  testId?: string;
  /** `alert` marks a figure that asks for action. */
  tone?: 'plain' | 'alert';
  className?: string;
}) {
  return (
    <Card
      className={cn(
        'justify-between gap-4 p-5',
        tone === 'alert' &&
          'not-dark:bg-signal not-dark:text-signal-foreground dark:border-signal/40 dark:bg-signal/12 not-dark:border-transparent not-dark:shadow-md not-dark:[--card-foreground:var(--signal-foreground)] not-dark:[--muted-foreground:var(--signal-foreground)]',
        className
      )}
    >
      <div className="flex items-center gap-2.5">
        <span
          className={cn(
            'flex size-9 shrink-0 items-center justify-center rounded-lg',
            tone === 'plain'
              ? 'bg-accent text-accent-foreground'
              : 'dark:bg-signal/20 dark:text-signal bg-current/15'
          )}
        >
          <Icon aria-hidden="true" className="size-[1.125rem]" />
        </span>
        <span className="text-card-foreground text-sm leading-snug font-medium">
          {label}
        </span>
      </div>
      {loading ? (
        <div role="status" aria-label={`Loading ${label}`}>
          <Skeleton className="h-8 w-12" />
          <Skeleton className="mt-2 h-4 w-20 max-w-full" />
        </div>
      ) : (
        <div>
          <div
            className="text-3xl leading-none font-bold tracking-tight tabular-nums"
            data-testid={testId}
          >
            {failed ? '—' : value}
          </div>
          <p className="text-muted-foreground mt-1.5 text-xs leading-snug">
            {failed ? 'could not load' : note}
          </p>
        </div>
      )}
    </Card>
  );
}

/** A titled dashboard card. */
export function WidgetCard({
  title,
  description,
  action,
  className,
  children,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Card className={cn('gap-0 overflow-hidden py-0', className)}>
      <CardHeader className="flex items-start justify-between gap-2 border-b py-3">
        <div>
          <h2 className="text-base leading-snug font-semibold tracking-tight">
            {title}
          </h2>
          {description ? (
            <p className="text-muted-foreground mt-0.5 text-sm leading-snug">
              {description}
            </p>
          ) : null}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </CardHeader>
      <CardContent className="py-5">{children}</CardContent>
    </Card>
  );
}

/** The empty state a widget shows when the organization has nothing to chart yet. */
export function WidgetEmpty({
  title = 'No data yet',
  description,
  icon: Icon = Inbox,
}: {
  title?: string;
  description?: string;
  icon?: LucideIcon;
}) {
  return (
    <Empty variant="inline" className="py-5" data-testid="widget-empty">
      <EmptyHeader>
        <EmptyMedia
          variant="icon"
          className="bg-accent text-accent-foreground shadow-well mb-1 size-12 rounded-xl"
        >
          <Icon aria-hidden="true" className="size-5" />
        </EmptyMedia>
        <EmptyTitle className="text-base">{title}</EmptyTitle>
        {description ? (
          <EmptyDescription>{description}</EmptyDescription>
        ) : null}
      </EmptyHeader>
    </Empty>
  );
}

/** Shown while a widget's data loads, so it never flashes an empty state first. */
export function WidgetLoading() {
  return (
    <div
      className="space-y-4"
      role="status"
      aria-busy="true"
      aria-label="Loading"
    >
      {['w-2/5', 'w-1/2', 'w-1/3'].map((width) => (
        <div key={width} className="space-y-2">
          <Skeleton className={cn('h-3', width)} />
          <Skeleton className="h-1.5 w-full" />
        </div>
      ))}
    </div>
  );
}

/** Shown when a widget's request failed. */
export function WidgetError({ what }: { what: string }) {
  return (
    <p
      className="bg-destructive/10 text-card-foreground flex items-start gap-2 rounded-lg p-3 text-sm"
      role="status"
    >
      <CircleAlert
        aria-hidden="true"
        className="text-destructive mt-0.5 size-4 shrink-0"
      />
      <span>Could not load {what}. Try refreshing the page.</span>
    </p>
  );
}

/**
 * Loading, then an error message if the request failed, then the content.
 * A failed list must never fall through to an empty state or a zero.
 */
export function QueryState({
  loading,
  error,
  what,
  children,
}: {
  loading: boolean;
  error: boolean;
  what: string;
  children: ReactNode;
}) {
  if (loading) return <WidgetLoading />;
  if (error) return <WidgetError what={what} />;
  return <>{children}</>;
}

/**
 * A labelled horizontal bar per item, scaled to the largest. Each row shows
 * its value (formatted by the caller) and share of the total.
 */
export function BreakdownBars({
  items,
  format = String,
  limit = 8,
}: {
  items: BreakdownItem[];
  format?: (value: number) => string;
  limit?: number;
}) {
  const shown = items.slice(0, limit);
  const total = items.reduce((sum, i) => sum + i.value, 0);
  const max = Math.max(...shown.map((i) => i.value), 0);
  return (
    <ul className="space-y-3">
      {shown.map((item) => {
        const width = max > 0 ? (item.value / max) * 100 : 0;
        const share = total > 0 ? Math.round((item.value / total) * 100) : 0;
        return (
          <li key={item.key} className="space-y-1">
            <div className="flex items-center justify-between gap-2 text-sm">
              <span className="text-card-foreground min-w-0">{item.label}</span>
              <span className="text-card-foreground shrink-0 font-medium tabular-nums">
                {format(item.value)}
                <span className="text-muted-foreground ml-1 text-xs font-normal">
                  ({share}%)
                </span>
              </span>
            </div>
            <div
              aria-hidden="true"
              className="bg-muted shadow-well h-2.5 w-full overflow-hidden rounded-full"
            >
              <div
                className="bg-primary h-full rounded-full"
                style={{ width: `${width}%` }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** One figure in a metrics grid. */
export function MetricTile({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: LucideIcon;
  label: string;
  value: ReactNode;
  hint?: string;
}) {
  return (
    <div className="bg-muted/70 shadow-well min-w-0 rounded-xl p-3 sm:p-4">
      <div className="text-muted-foreground mb-2 flex items-start gap-2 text-sm leading-snug">
        <Icon
          aria-hidden="true"
          className="text-primary mt-0.5 size-4 shrink-0"
        />
        {label}
      </div>
      <div className="text-2xl leading-none font-semibold tracking-tight break-words tabular-nums">
        {value}
      </div>
      {hint ? (
        <div className="text-muted-foreground mt-1.5 text-xs">{hint}</div>
      ) : null}
    </div>
  );
}
