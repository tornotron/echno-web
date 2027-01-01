'use client';

import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { CircleAlert, Inbox, RotateCcw } from 'lucide-react';
import { Button } from '@/components/shadcn/button';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyErrorMedia,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/shadcn/empty';
import { cn } from '@/lib/utils/index';

interface EmptyStateProps {
  /** The icon of the thing that will be listed here. */
  icon?: LucideIcon;
  title: string;
  /** What will appear here, and what makes it appear. */
  description?: ReactNode;
  /** The next step, as a button or a link. */
  action?: ReactNode;
  /** `compact` is for a panel inside a page; the default fills a list. */
  size?: 'default' | 'compact';
  className?: string;
}

/**
 * What a list shows while it has nothing to show: what belongs here and the
 * next thing to do. It has no surface of its own, so it sits in a card.
 */
export function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  action,
  size = 'default',
  className,
}: EmptyStateProps) {
  return (
    <Empty
      variant="inline"
      data-testid="empty-state"
      className={cn(size === 'default' ? 'py-12' : 'py-6', className)}
    >
      <EmptyHeader>
        <EmptyMedia
          variant="icon"
          className="bg-accent text-accent-foreground size-12 rounded-xl"
        >
          <Icon aria-hidden="true" className="size-5" />
        </EmptyMedia>
        <EmptyTitle className="text-base">{title}</EmptyTitle>
        {description && <EmptyDescription>{description}</EmptyDescription>}
      </EmptyHeader>
      {action && <EmptyContent>{action}</EmptyContent>}
    </Empty>
  );
}

interface ErrorStateProps {
  title: string;
  description?: ReactNode;
  /** Runs the failed request again. */
  onRetry?: () => void;
  className?: string;
}

/**
 * What a list shows when its request failed. It never reads as an empty list,
 * and it offers to try again. A page that cannot load at all uses
 * `LoadErrorNotice`.
 */
export function ErrorState({
  title,
  description = 'Check your connection and try again.',
  onRetry,
  className,
}: ErrorStateProps) {
  return (
    <Empty variant="inline" role="alert" className={cn('py-12', className)}>
      <EmptyHeader>
        <EmptyErrorMedia className="size-12 rounded-xl">
          <CircleAlert aria-hidden="true" className="size-5" />
        </EmptyErrorMedia>
        <EmptyTitle className="text-base">{title}</EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
      {onRetry && (
        <EmptyContent>
          <Button variant="outline" size="sm" onClick={onRetry}>
            <RotateCcw className="h-4 w-4" />
            Try again
          </Button>
        </EmptyContent>
      )}
    </Empty>
  );
}
