'use client';

import { useState } from 'react';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { Eye, LayoutGrid, List } from 'lucide-react';
import {
  ObservationReviewStatus,
  ObservationSource,
  observationReviewStatusLabels,
  observationSourceLabels,
} from '@tornotron/echno-core/inspection/types';
import type { Observation } from '@tornotron/echno-core/inspection/types';
import { useVisionModels } from '@tornotron/echno-core/vision/hooks';
import {
  useObservationPageEvidence,
  useObservations,
  useResponsibleName,
} from '@/hooks/inspection';
import { ApiError } from '@/lib/api/api-client';
import { moduleDeniedPath } from '@/lib/billing/paths';
import { Button } from '@/components/shadcn/button';
import { Card } from '@/components/shadcn/card';
import {
  EmptyState,
  ErrorState,
  FilterBar,
  FilterField,
  Pagination,
} from '@/components/common';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/shadcn/select';
import { Skeleton } from '@/components/shadcn/skeleton';
import { useVisionEnabled } from '@/hooks/use-vision-enabled';
import {
  DetectionFilters,
  EMPTY_DETECTION_FILTERS,
  detectionListParams,
} from './detection-filters';
import type { DetectionFilterValue } from './detection-filters';
import { ObservationGrid } from './observation-grid';
import { ObservationReviewSheet } from './observation-review-sheet';
import { ObservationRow } from './observation-row';
import { ObservationSummary } from './observation-summary';

/** Sentinel for "no filter": Radix Select cannot hold an empty string value. */
const ALL = 'ALL';
const PAGE_SIZE = 20;
/** The grid shows more at once; still under the bulk review's 100-id limit. */
const GRID_PAGE_SIZE = 48;
const LOADING_ROWS = ['a', 'b', 'c', 'd'] as const;

interface ObservationQueueProps {
  /** Project whose observations to list. */
  projectId: number | undefined;
  /** Narrow to one inspection's observations (the inspection detail uses this). */
  inspectionId?: string;
  /** The status the list opens on; the review queue opens on pending. */
  initialStatus?: ObservationReviewStatus | typeof ALL;
  /** First in the filter bar, for the page's project picker. */
  leadingFilter?: ReactNode;
  /** Shows the count at each review status above the filters. */
  showSummary?: boolean;
  /** Offered when nothing has been recorded yet, to record the first one. */
  addAction?: ReactNode;
}

/**
 * The observation queue: what a model, a device or a person recorded on the
 * project, pending first, with the review drawer on each row. The list is
 * served paged and filtered by the backend, so the filters go into the
 * query rather than over the fetched rows.
 */
export function ObservationQueue({
  projectId,
  inspectionId,
  initialStatus = ObservationReviewStatus.PENDING,
  leadingFilter,
  showSummary = false,
  addAction,
}: ObservationQueueProps) {
  const [status, setStatus] = useState<string>(initialStatus);
  const [source, setSource] = useState<string>(ALL);
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<Observation | null>(null);
  const [view, setView] = useState<'table' | 'grid'>('table');
  const [detection, setDetection] = useState<DetectionFilterValue>(
    EMPTY_DETECTION_FILTERS
  );

  // The model findings tools (grid, model filters) need the vision module;
  // its endpoints answer 404 without it, so nothing is fetched or shown
  // until the enabled-module set says it is on.
  const visionEnabled = useVisionEnabled();
  const showDetection = visionEnabled && source === ObservationSource.AI;
  const effectiveView = showDetection ? view : 'table';
  const { data: models } = useVisionModels({ enabled: showDetection });

  const listParams = {
    projectId,
    inspectionId,
    reviewStatus:
      status === ALL ? undefined : (status as ObservationReviewStatus),
    source: source === ALL ? undefined : (source as ObservationSource),
    ...(showDetection ? detectionListParams(detection) : {}),
    page,
    size: effectiveView === 'grid' ? GRID_PAGE_SIZE : PAGE_SIZE,
  };
  const { data, isLoading, isError, error, refetch } =
    useObservations(listParams);

  const rows = data?.content ?? [];
  const totalPages = data?.totalPages ?? 0;
  const nameOf = useResponsibleName();
  const pageEvidence = useObservationPageEvidence(rows);

  // A decision on the last row of a later page shrinks the result below
  // the page in hand; fall back to the last page that still exists. Set
  // during render, as React advises for state adjusted to fresh data, so
  // the query re-issues with the clamped page without an extra commit.
  if (data && page > 0 && page >= data.totalPages) {
    setPage(Math.max(0, data.totalPages - 1));
  }

  const changeStatus = (value: string) => {
    setStatus(value);
    setPage(0);
  };
  const clearFilters = () => {
    setSource(ALL);
    setDetection(EMPTY_DETECTION_FILTERS);
    changeStatus(ALL);
  };
  const narrowed =
    status !== ALL ||
    source !== ALL ||
    (showDetection &&
      JSON.stringify(detection) !== JSON.stringify(EMPTY_DETECTION_FILTERS));
  const caughtUp = status === ObservationReviewStatus.PENDING && source === ALL;

  return (
    <div className="space-y-4 sm:space-y-6">
      {showSummary && projectId !== undefined && (
        <ObservationSummary projectId={projectId} onSelect={changeStatus} />
      )}

      <FilterBar
        label="Observation filters"
        onClear={narrowed ? clearFilters : undefined}
        summary={
          data &&
          `${data.totalElements} observation${data.totalElements === 1 ? '' : 's'}`
        }
      >
        {leadingFilter}
        <FilterField label="Status" htmlFor="observation-status">
          <Select value={status} onValueChange={changeStatus}>
            <SelectTrigger id="observation-status" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All statuses</SelectItem>
              {Object.values(ObservationReviewStatus).map((value) => (
                <SelectItem key={value} value={value}>
                  {observationReviewStatusLabels[value]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FilterField>
        <FilterField label="Source" htmlFor="observation-source">
          <Select
            value={source}
            onValueChange={(value) => {
              setSource(value);
              setPage(0);
            }}
          >
            <SelectTrigger id="observation-source" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All sources</SelectItem>
              {Object.values(ObservationSource).map((value) => (
                <SelectItem key={value} value={value}>
                  {observationSourceLabels[value]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FilterField>
        {showDetection && (
          <div
            className="flex items-center gap-1"
            role="group"
            aria-label="View"
          >
            <Button
              variant={effectiveView === 'table' ? 'default' : 'outline'}
              aria-pressed={effectiveView === 'table'}
              onClick={() => {
                setView('table');
                setPage(0);
              }}
            >
              <List className="h-4 w-4" />
              List
            </Button>
            <Button
              variant={effectiveView === 'grid' ? 'default' : 'outline'}
              aria-pressed={effectiveView === 'grid'}
              onClick={() => {
                setView('grid');
                setPage(0);
              }}
            >
              <LayoutGrid className="h-4 w-4" />
              Grid
            </Button>
          </div>
        )}
        {showDetection && (
          <div className="order-last w-full border-t pt-3">
            <DetectionFilters
              value={detection}
              models={models}
              onChange={(next) => {
                setDetection(next);
                setPage(0);
              }}
            />
          </div>
        )}
      </FilterBar>

      <Card className="gap-0 overflow-clip py-0">
        {isLoading ? (
          <ul
            role="status"
            aria-busy="true"
            aria-label="Loading observations"
            className="divide-y"
          >
            {LOADING_ROWS.map((key) => (
              <li key={key} className="flex gap-4 px-4 py-4 sm:px-5">
                <Skeleton className="size-16 shrink-0 rounded-lg sm:size-20" />
                <div className="flex-1 space-y-2.5 pt-1">
                  <Skeleton className="h-4 w-2/5" />
                  <Skeleton className="h-3 w-4/5" />
                  <Skeleton className="h-3 w-3/5" />
                </div>
              </li>
            ))}
          </ul>
        ) : isError ? (
          error instanceof ApiError && error.status === 402 ? (
            <div data-testid="module-denied">
              <EmptyState
                icon={Eye}
                title="Observations are not in your plan"
                description="They come with the inspections module."
                action={
                  <Button asChild size="sm">
                    <Link href={moduleDeniedPath('inspections')}>
                      See plan options
                    </Link>
                  </Button>
                }
              />
            </div>
          ) : (
            <ErrorState
              title="The observations could not be loaded"
              onRetry={() => void refetch()}
            />
          )
        ) : rows.length === 0 ? (
          narrowed ? (
            <EmptyState
              icon={Eye}
              title={
                caughtUp
                  ? 'Nothing is waiting for review'
                  : 'No observations match these filters'
              }
              description={
                caughtUp
                  ? 'Findings from cameras, drones and models wait here until someone decides on them. What a person records is accepted at once.'
                  : 'Widen the filters to see more.'
              }
              action={
                <Button variant="outline" size="sm" onClick={clearFilters}>
                  Show all observations
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={Eye}
              title="No observations yet"
              description="What people, cameras, drones and models see on site is listed here, with its photos, place and time."
              action={addAction}
            />
          )
        ) : effectiveView === 'grid' ? (
          <div className="p-4 sm:p-5">
            <ObservationGrid
              // A new page or filter starts a fresh selection: only tiles the
              // reviewer has in front of them are ever sent.
              key={JSON.stringify(listParams)}
              rows={rows}
              pageEvidence={pageEvidence}
              onOpen={setSelected}
            />
          </div>
        ) : (
          <ul className="divide-y">
            {rows.map((observation) => (
              <ObservationRow
                key={observation.id}
                observation={observation}
                evidence={pageEvidence.get(observation.id)}
                reportedBy={nameOf(observation.reportedById)}
                onOpen={() => setSelected(observation)}
              />
            ))}
          </ul>
        )}
        {(totalPages > 1 || page > 0) && (
          <Pagination
            className="flex-wrap gap-3 border-t"
            currentPage={page + 1}
            totalPages={totalPages}
            onPageChange={(next) => setPage(next - 1)}
          />
        )}
      </Card>

      <ObservationReviewSheet
        observation={selected}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      />
    </div>
  );
}
