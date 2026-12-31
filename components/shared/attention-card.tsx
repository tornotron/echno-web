import Link from 'next/link';
import { CheckCircle, Loader2 } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/shadcn/card';
import { cn } from '@/lib/utils/index';
import type { AttentionItem } from '@/lib/dashboard/attention-item';

export type { AttentionItem } from '@/lib/dashboard/attention-item';

interface AttentionCardProps {
  description: string;
  items: AttentionItem[];
  /** Every matching row, when `items` is a capped selection of them. */
  total?: number;
  emptyText: string;
  isLoading?: boolean;
  className?: string;
  'data-testid'?: string;
}

const toneClass = {
  red: 'text-red-600',
  amber: 'text-amber-600',
} as const;

/**
 * The right-hand summary on a dashboard: the few records that want someone's
 * attention, each linking to its own page. Pairs with the action ribbon, which
 * holds the dashboard's operations.
 */
export function AttentionCard({
  description,
  items,
  total = items.length,
  emptyText,
  isLoading,
  className,
  'data-testid': testId = 'attention-card',
}: AttentionCardProps) {
  const more = total - items.length;

  return (
    <Card data-testid={testId} className={className}>
      <CardHeader>
        <CardTitle className="text-sm font-semibold">Needs Attention</CardTitle>
        <CardDescription className="text-muted-foreground text-xs">
          {description}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex justify-center py-4">
            <Loader2 className="h-5 w-5 animate-spin text-zinc-400" />
          </div>
        ) : items.length === 0 ? (
          <div className="flex items-center gap-2 text-sm text-zinc-500 dark:text-zinc-400">
            <CheckCircle className="h-4 w-4 text-green-600" />
            {emptyText}
          </div>
        ) : (
          <ul className="space-y-1">
            {items.map(({ key, title, detail, href, icon: Icon, tone }) => (
              <li key={key}>
                <Link
                  href={href}
                  className="hover:bg-muted/60 flex items-start gap-2.5 rounded-md px-2 py-2 transition-colors"
                >
                  <Icon
                    className={cn(
                      'mt-0.5 h-4 w-4 shrink-0',
                      toneClass[tone ?? 'red']
                    )}
                  />
                  <span className="min-w-0">
                    <span className="block truncate text-sm text-zinc-800 dark:text-zinc-200">
                      {title}
                    </span>
                    <span className="block text-xs text-zinc-500 dark:text-zinc-400">
                      {detail}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {!isLoading && more > 0 && (
          <p className="mt-2 px-2 text-xs text-zinc-500 dark:text-zinc-400">
            and {more} more
          </p>
        )}
      </CardContent>
    </Card>
  );
}
