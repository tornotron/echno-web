'use client';

import type { ReactNode } from 'react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/shadcn/tooltip';

/**
 * Wraps edit and add actions on an item. While a client remark on the item is
 * open the actions are shown greyed out and cannot be used, with a tooltip
 * naming the remark; otherwise they render as they are.
 */
export function HeldActions({
  message,
  children,
  className,
}: {
  /** The hold's explanation, or null when nothing is held. */
  message: string | null;
  children: ReactNode;
  className?: string;
}) {
  if (!message) {
    return <>{children}</>;
  }
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <span
            tabIndex={0}
            aria-disabled="true"
            aria-label={message}
            data-testid="held-actions"
            className={className ?? 'inline-flex flex-wrap gap-2'}
          >
            <span
              inert
              className="pointer-events-none inline-flex flex-wrap gap-2 opacity-50"
            >
              {children}
            </span>
          </span>
        </TooltipTrigger>
        <TooltipContent className="max-w-xs">{message}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
