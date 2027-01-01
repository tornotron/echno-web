'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { format } from 'date-fns';
import { ClipboardList } from 'lucide-react';
import { EmptyState, ErrorState } from '@/components/common';
import { Card } from '@/components/shadcn/card';
import { Skeleton } from '@/components/shadcn/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/shadcn/table';
import { routes } from '@/nav';
import { SpatialBreadcrumb } from '@/components/shared/spatial-breadcrumb';
import { compliancePercentage, type Inspection } from '@/types/inspection';
import {
  InspectionResultBadge,
  InspectionStatusBadge,
  InspectionTypeBadge,
} from './inspection-badges';

interface InspectionTableProps {
  inspections: Inspection[];
  isLoading?: boolean;
  /** Hidden on the QA/QC and Safety pages, where every row shares a type. */
  showType?: boolean;
  /** A filter is set, so an empty list means no match rather than no work. */
  filtered?: boolean;
  /** Offered when there is no inspection at all. */
  emptyAction?: ReactNode;
  /** Set when the list failed to load; runs the request again. */
  onRetry?: () => void;
}

/** Scheduled dates arrive as `YYYY-MM-DD`, so they are formatted, not parsed as instants. */
function scheduledOn(inspection: Inspection): string {
  return inspection.scheduledDate
    ? format(new Date(inspection.scheduledDate), 'dd MMM yyyy')
    : 'Not scheduled';
}

export function InspectionTable({
  inspections,
  isLoading = false,
  showType = true,
  filtered = true,
  emptyAction,
  onRetry,
}: InspectionTableProps) {
  if (isLoading) return <TableSkeleton />;

  if (onRetry) {
    return (
      <Card className="py-0">
        <ErrorState
          title="The inspections could not be loaded"
          onRetry={onRetry}
        />
      </Card>
    );
  }

  if (inspections.length === 0) {
    return (
      <Card className="py-0">
        <EmptyState
          icon={ClipboardList}
          title={
            filtered
              ? 'No inspections match these filters'
              : 'No inspections yet'
          }
          description={
            filtered
              ? 'Widen the filters to see more.'
              : 'Each inspection is listed here with its result, defects and compliance.'
          }
          action={filtered ? undefined : emptyAction}
        />
      </Card>
    );
  }

  return (
    <>
      {/* ── Mobile (<md) ─────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-3 md:hidden">
        {inspections.map((inspection) => (
          <InspectionCard
            key={inspection.id}
            inspection={inspection}
            showType={showType}
          />
        ))}
      </div>

      {/* ── Desktop (md+) ────────────────────────────────────────────────── */}
      <Card className="hidden p-0 md:block">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Inspection</TableHead>
                {showType && <TableHead>Type</TableHead>}
                <TableHead>Scheduled</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Result</TableHead>
                <TableHead className="text-right">Check points</TableHead>
                <TableHead className="text-right">Defects</TableHead>
                <TableHead className="text-right">Compliance</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {inspections.map((inspection) => (
                <TableRow key={inspection.id}>
                  <TableCell>
                    <Link
                      href={routes.inspections.detail(inspection.id).href}
                      className="hover:underline"
                    >
                      <span className="font-medium">{inspection.title}</span>
                      {inspection.inspectionNumber && (
                        <span className="text-muted-foreground block text-xs">
                          {inspection.inspectionNumber}
                        </span>
                      )}
                    </Link>
                    <SpatialBreadcrumb
                      path={inspection.spatialPath}
                      className="mt-0.5 text-xs"
                    />
                  </TableCell>
                  {showType && (
                    <TableCell>
                      <InspectionTypeBadge type={inspection.type} />
                    </TableCell>
                  )}
                  <TableCell className="text-muted-foreground whitespace-nowrap">
                    {scheduledOn(inspection)}
                  </TableCell>
                  <TableCell>
                    <InspectionStatusBadge status={inspection.status} />
                  </TableCell>
                  <TableCell>
                    <InspectionResultBadge result={inspection.result} />
                  </TableCell>
                  <TableCell className="text-muted-foreground text-right tabular-nums">
                    {inspection.passedCheckPoints}/{inspection.totalCheckPoints}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {inspection.defectsFound}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {compliancePercentage(inspection)}%
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>
    </>
  );
}

/**
 * One inspection as a stacked card.
 *
 * An eight-column table on a phone is a horizontal scroll, and this list is
 * read on site far more often than at a desk, so below `md` the row becomes a
 * card that fits the screen it is actually held in.
 */
function InspectionCard({
  inspection,
  showType,
}: {
  inspection: Inspection;
  showType: boolean;
}) {
  return (
    <Card className="gap-0 p-0 transition-shadow active:opacity-80">
      <Link
        href={routes.inspections.detail(inspection.id).href}
        className="flex flex-col gap-3 p-4"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-sm leading-snug font-medium">
              {inspection.title}
            </p>
            {inspection.inspectionNumber && (
              <p className="text-muted-foreground text-xs">
                {inspection.inspectionNumber}
              </p>
            )}
            <SpatialBreadcrumb
              path={inspection.spatialPath}
              className="mt-0.5 text-xs"
            />
          </div>
          <InspectionStatusBadge status={inspection.status} />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {showType && <InspectionTypeBadge type={inspection.type} />}
          <InspectionResultBadge result={inspection.result} />
        </div>

        <div className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
          <span>{scheduledOn(inspection)}</span>
          <span className="tabular-nums">
            {inspection.passedCheckPoints}/{inspection.totalCheckPoints} passed
          </span>
          {inspection.defectsFound > 0 && (
            <span className="tabular-nums">
              {inspection.defectsFound} defects
            </span>
          )}
          <span className="ml-auto tabular-nums">
            {compliancePercentage(inspection)}% compliance
          </span>
        </div>
      </Link>
    </Card>
  );
}

function TableSkeleton() {
  return (
    <Card className="p-5">
      <div className="space-y-3">
        {/* One bar per row of a full page, so the list keeps its height when
            the rows arrive. */}
        {Array.from({ length: 10 }, (_, index) => (
          <Skeleton key={index} className="h-12 w-full" />
        ))}
      </div>
    </Card>
  );
}
