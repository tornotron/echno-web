'use client';

import { CheckCircle2, Clock, PencilLine, XCircle } from 'lucide-react';
import { ObservationReviewStatus } from '@tornotron/echno-core/inspection/types';
import {
  StatTile,
  StatTileGrid,
  shareOf,
} from '@/components/shared/stat-tiles';
import { Skeleton } from '@/components/shadcn/skeleton';
import { useObservations } from '@/hooks/inspection';

/**
 * How many of the project's observations stand at each review status. The
 * backend has no summary for this, so each figure is the total of that
 * status's own list, asked for with a single row. A figure that failed to
 * load is a dash, never a zero.
 */
export function ObservationSummary({
  projectId,
  onSelect,
}: {
  projectId: number;
  /** Shows the list behind a figure. */
  onSelect: (status: ObservationReviewStatus) => void;
}) {
  const count = (reviewStatus: ObservationReviewStatus) => ({
    projectId,
    reviewStatus,
    page: 0,
    size: 1,
  });
  const pending = useObservations(count(ObservationReviewStatus.PENDING));
  const accepted = useObservations(count(ObservationReviewStatus.ACCEPTED));
  const modified = useObservations(count(ObservationReviewStatus.MODIFIED));
  const rejected = useObservations(count(ObservationReviewStatus.REJECTED));
  const queries = [pending, accepted, modified, rejected];
  const total = queries.every((query) => query.data)
    ? queries.reduce((sum, query) => sum + (query.data?.totalElements ?? 0), 0)
    : undefined;

  const tiles = [
    {
      status: ObservationReviewStatus.PENDING,
      query: pending,
      label: 'Waiting for review',
      icon: Clock,
      tone: 'amber',
    },
    {
      status: ObservationReviewStatus.ACCEPTED,
      query: accepted,
      label: 'Accepted',
      icon: CheckCircle2,
      tone: 'green',
    },
    {
      status: ObservationReviewStatus.MODIFIED,
      query: modified,
      label: 'Accepted with changes',
      icon: PencilLine,
      tone: 'blue',
    },
    {
      status: ObservationReviewStatus.REJECTED,
      query: rejected,
      label: 'Rejected',
      icon: XCircle,
      tone: 'neutral',
    },
  ] as const;

  return (
    <StatTileGrid>
      {tiles.map(({ status, query, label, icon, tone }) => {
        const value = query.data?.totalElements;
        return (
          <StatTile
            key={status}
            label={label}
            icon={icon}
            tone={tone}
            value={
              query.isLoading ? (
                <Skeleton className="h-7 w-12" />
              ) : (
                (value ?? '—')
              )
            }
            hint={query.isError ? 'could not load' : undefined}
            share={
              value === undefined || total === undefined
                ? undefined
                : shareOf(value, total)
            }
            onClick={() => onSelect(status)}
          />
        );
      })}
    </StatTileGrid>
  );
}
