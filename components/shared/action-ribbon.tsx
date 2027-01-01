import type { LucideIcon } from 'lucide-react';
import Link from 'next/link';

import { Button } from '@/components/shadcn/button';
import { cn } from '@/lib/utils/index';

/**
 * One operation offered on a dashboard's action ribbon. `hidden` carries the
 * reader's permission for it, so a row the reader may not use is never drawn.
 */
export interface RibbonAction {
  label: string;
  icon: LucideIcon;
  /** Where the action leads. */
  href?: string;
  /** For an action that opens a dialog in place. */
  onClick?: () => void;
  hidden?: boolean;
}

interface ActionRibbonProps {
  /** Names the toolbar for screen readers, e.g. "Project actions". */
  label: string;
  actions: RibbonAction[];
  className?: string;
}

/**
 * The strip of frequently used operations under a dashboard's header.
 *
 * Dashboards keep their operations here and leave the body, the right-hand
 * column included, to information. The strip draws only the actions the
 * reader may use and is left out entirely when there are none, so a
 * read-only reader never sees an empty bar.
 */
export function ActionRibbon({ label, actions, className }: ActionRibbonProps) {
  const shown = actions.filter((action) => !action.hidden);
  if (shown.length === 0) return null;

  return (
    <div
      role="toolbar"
      aria-label={label}
      data-testid="action-ribbon"
      className={cn(
        'bg-card [&_svg]:text-primary flex flex-wrap items-center gap-1 rounded-xl border p-1.5 shadow-sm',
        className
      )}
    >
      {shown.map(({ label: actionLabel, icon: Icon, href, onClick }) =>
        href ? (
          <Button
            key={actionLabel}
            variant="ghost"
            size="sm"
            className="shrink-0"
            asChild
          >
            <Link href={href}>
              <Icon className="h-4 w-4" />
              {actionLabel}
            </Link>
          </Button>
        ) : (
          <Button
            key={actionLabel}
            type="button"
            variant="ghost"
            size="sm"
            className="shrink-0"
            onClick={onClick}
          >
            <Icon className="h-4 w-4" />
            {actionLabel}
          </Button>
        )
      )}
    </div>
  );
}
