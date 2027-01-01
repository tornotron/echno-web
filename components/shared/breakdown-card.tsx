import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Card } from '@/components/shadcn/card';

export interface BreakdownPart {
  label: string;
  count: number;
  /** Any CSS colour; use a `--chart-*` token. */
  color: string;
}

/**
 * One total split into its parts: a single bar cut by share, with the counts
 * under it. Parts that do not add up to the total leave the rest of the bar
 * empty.
 */
export function BreakdownCard({
  title,
  total,
  unit,
  parts,
  href,
  hrefLabel = 'View all',
}: {
  title: string;
  total: number;
  /** What is counted, for example "in this project". */
  unit: string;
  parts: BreakdownPart[];
  href?: string;
  hrefLabel?: string;
}) {
  return (
    <Card className="gap-0 p-5">
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-sm font-semibold">{title}</h2>
        {href && (
          <Link
            href={href}
            className="text-primary group inline-flex items-center gap-1 text-sm hover:underline"
          >
            {hrefLabel}
            <ArrowRight aria-hidden="true" className="size-3.5" />
          </Link>
        )}
      </div>
      <p className="mt-3 text-3xl leading-none font-bold tracking-tight tabular-nums">
        {total}
        <span className="text-muted-foreground ml-2 text-xs font-normal tracking-normal">
          {unit}
        </span>
      </p>
      <div
        aria-hidden="true"
        className="bg-muted mt-4 flex h-2.5 gap-0.5 overflow-hidden rounded-full"
      >
        {total > 0 &&
          parts
            .filter((part) => part.count > 0)
            .map((part) => (
              <div
                key={part.label}
                style={{
                  width: `${(part.count / total) * 100}%`,
                  backgroundColor: part.color,
                }}
              />
            ))}
      </div>
      <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-3">
        {parts.map((part) => (
          <div key={part.label} className="flex flex-col-reverse">
            <dt className="text-muted-foreground flex items-center gap-1.5 text-xs">
              <span
                aria-hidden="true"
                className="size-2 rounded-full"
                style={{ backgroundColor: part.color }}
              />
              {part.label}
            </dt>
            <dd className="text-lg font-semibold tabular-nums">{part.count}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}
