import { HelpNote } from '@/components/common/help-note';
import { SectionIcon } from '@/components/common/section-icon';
import { cn } from '@/lib/utils';

interface PageHeaderProps {
  title: string;
  description?: React.ReactNode;
  /** Alias for description */
  subtitle?: React.ReactNode;
  /**
   * The longer rules behind the page, opened from a button beside the title.
   * The description stays one sentence.
   */
  help?: React.ReactNode;
  /** Shown left of the title in place of the section's icon */
  avatar?: React.ReactNode;
  /** Optional badge rendered next to the title */
  badge?: React.ReactNode;
  /** Optional actions (buttons, etc.) rendered on the right */
  actions?: React.ReactNode;
  className?: string;
  /**
   * When true the header sticks below the global app bar (top-16) while the
   * page content scrolls beneath it. Use on create/edit pages where actions
   * live in the header and must stay accessible without scrolling.
   */
  sticky?: boolean;
}

export function PageHeader({
  title,
  description,
  subtitle,
  help,
  avatar,
  badge,
  actions,
  className,
  sticky,
}: PageHeaderProps) {
  const desc = description ?? subtitle;

  return (
    <header
      className={cn(
        'page-panel flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between',
        sticky &&
          'sticky top-16 z-10 -mx-3 -mt-3 rounded-t-none py-3 sm:-mx-4 sm:-mt-4 lg:-mx-6 lg:-mt-6',
        className
      )}
    >
      <div className="flex min-w-0 items-center gap-4">
        {avatar ?? <SectionIcon />}
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h1 className="page-title text-pretty [overflow-wrap:anywhere]">
              {title}
            </h1>
            {badge}
            {help && <HelpNote subject={title}>{help}</HelpNote>}
          </div>
          {desc && (
            <div
              className="text-muted-foreground mt-1 max-w-prose text-pretty"
              style={{ fontSize: 'var(--page-header-desc-size)' }}
            >
              {desc}
            </div>
          )}
        </div>
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2 sm:max-w-[60%] sm:justify-end">
          {actions}
        </div>
      )}
    </header>
  );
}
