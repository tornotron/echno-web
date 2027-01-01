'use client';

import type { LucideIcon } from 'lucide-react';
import {
  StatTile,
  StatTileGrid,
  type StatTone,
} from '@/components/shared/stat-tiles';
import { Skeleton } from '@/components/shadcn/skeleton';

export interface InspectionStatItem {
  label: string;
  count: number | string;
  icon: LucideIcon;
  description?: string;
  valueClass?: string;
  iconBg?: string;
  iconClass?: string;
  /** Read apart from the other figures, so their failure leaves it shown. */
  separateRead?: boolean;
}

const toneOf = (classes = ''): StatTone =>
  /(red|rose)-/.test(classes)
    ? 'red'
    : /(amber|yellow|orange)-/.test(classes)
      ? 'amber'
      : /(green|emerald|teal)-/.test(classes)
        ? 'green'
        : /(blue|sky)-/.test(classes)
          ? 'blue'
          : 'neutral';

export function InspectionStats({
  stats: given,
  isLoading = false,
  isError = false,
}: {
  stats: InspectionStatItem[];
  isLoading?: boolean;
  /** The figures could not be read: each tile says so, never a zero. */
  isError?: boolean;
}) {
  const stats = isError
    ? given.map((stat) =>
        stat.separateRead
          ? stat
          : { ...stat, count: '—', description: 'could not load' }
      )
    : given;

  if (isLoading) {
    return (
      <StatTileGrid>
        {stats.map(({ label, icon }) => (
          <StatTile
            key={label}
            label={label}
            icon={icon}
            value={<Skeleton className="h-8 w-16" />}
          />
        ))}
      </StatTileGrid>
    );
  }

  return (
    <StatTileGrid>
      {stats.map(
        ({ label, count, icon, description, valueClass, iconClass }) => (
          <StatTile
            key={label}
            label={label}
            value={count}
            icon={icon}
            hint={description}
            tone={toneOf(`${iconClass ?? ''} ${valueClass ?? ''}`)}
          />
        )
      )}
    </StatTileGrid>
  );
}
