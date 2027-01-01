'use client';

import { useMemo, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { FolderKanban, ShieldAlert } from 'lucide-react';
import { useEmployeeLookup } from '@tornotron/echno-core/employee/hooks';
import { Badge } from '@/components/shadcn/badge';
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
import { type Ncr, ncrTypeLabels } from '@/types/inspection';
import {
  NcrDueDate,
  NcrOverdueBadge,
  NcrSeverityBadge,
  NcrStatusBadge,
} from './inspection-badges';
import { NcrDetailSheet } from './ncr-detail-sheet';

interface NcrTableProps {
  ncrs: Ncr[];
  isLoading?: boolean;
  /** A filter is set, so an empty list means no match. */
  filtered?: boolean;
  /** Offered when there is no NCR at all. */
  emptyAction?: ReactNode;
  /** Set when the list failed to load; runs the request again. */
  onRetry?: () => void;
}

/**
 * NCR list.
 *
 * Rows are read-only: the lifecycle moves happen in the detail sheet, where
 * the step is recorded together with the remarks explaining it. A bare
 * "Advance" control here would have moved an NCR with no such record.
 */
export function NcrTable({
  ncrs,
  isLoading = false,
  filtered = true,
  emptyAction,
  onRetry,
}: NcrTableProps) {
  const [triaged, setTriaged] = useState<Ncr | undefined>();
  const engineerName = useEngineerNames();

  if (isLoading) {
    return (
      <Card variant="panel" className="p-5">
        <div className="space-y-3">
          {/* One bar per row of a full page, so the list keeps its height
              when the rows arrive. */}
          {Array.from({ length: 10 }, (_, index) => (
            <Skeleton key={index} className="h-12 w-full" />
          ))}
        </div>
      </Card>
    );
  }

  if (onRetry) {
    return (
      <Card className="py-0">
        <ErrorState title="The NCRs could not be loaded" onRetry={onRetry} />
      </Card>
    );
  }

  if (ncrs.length === 0) {
    return (
      <Card className="py-0">
        <EmptyState
          icon={ShieldAlert}
          title={filtered ? 'No NCRs match these filters' : 'No NCRs yet'}
          description={
            filtered
              ? 'Widen the filters to see more.'
              : 'A report raised against an inspection is followed here, from the finding to its sign-off.'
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
        {ncrs.map((ncr) => (
          <NcrCard
            key={ncr.id}
            ncr={ncr}
            engineerName={engineerName(ncr.siteEngineerId)}
            onOpen={() => setTriaged(ncr)}
          />
        ))}
      </div>

      {/* ── Desktop (md+) ────────────────────────────────────────────────── */}
      <Card variant="panel" className="hidden md:block">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>NCR</TableHead>
                <TableHead>Project</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Severity</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Site Engineer</TableHead>
                <TableHead>Target</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ncrs.map((ncr) => (
                <TableRow
                  key={ncr.id}
                  className="hover:bg-muted/50 cursor-pointer"
                  onClick={() => setTriaged(ncr)}
                >
                  <TableCell>
                    {/*
                      The row handles pointer clicks, but the title stays a
                      real button so the sheet is reachable by keyboard.
                    */}
                    <button
                      type="button"
                      className="focus-visible:ring-ring rounded-sm text-left focus-visible:ring-2 focus-visible:outline-none"
                      onClick={() => setTriaged(ncr)}
                    >
                      <span className="font-medium">{ncr.title}</span>
                      <span className="text-muted-foreground block text-xs">
                        {ncr.ncrNumber}
                      </span>
                    </button>
                  </TableCell>
                  <TableCell>
                    <NcrProjectLink ncr={ncr} />
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{ncrTypeLabels[ncr.type]}</Badge>
                  </TableCell>
                  <TableCell>
                    <NcrSeverityBadge severity={ncr.severity} />
                  </TableCell>
                  <TableCell>
                    <NcrStatusBadge status={ncr.status} />
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {engineerName(ncr.siteEngineerId) ?? 'Unassigned'}
                  </TableCell>
                  <TableCell>
                    <NcrDueDate ncr={ncr} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>

      <NcrDetailSheet
        ncr={triaged}
        onOpenChange={(open) => !open && setTriaged(undefined)}
      />
    </>
  );
}

/**
 * Resolves a site engineer id to a display name.
 *
 * The NCR carries only the employee id, so the name has to come from the
 * directory. The lookup projection is used rather than the full employee list
 * because it is readable by any tenant member, and a site engineer triaging
 * NCRs will usually not hold the management role the full list requires.
 */
function useEngineerNames() {
  const { data: employees = [] } = useEmployeeLookup();

  const byId = useMemo(
    () => new Map(employees.map((employee) => [employee.id, employee.name])),
    [employees]
  );

  return (id?: number): string | undefined => {
    if (id == null) return undefined;
    // Falls back to the bare id so an engineer outside the readable directory
    // still shows as somebody rather than as unassigned.
    return byId.get(id) ?? `#${id}`;
  };
}

/**
 * One NCR as a stacked card.
 *
 * Six columns do not fit a phone, and triaging NCRs is exactly the job that
 * happens away from a desk, so below `md` the row becomes a card that opens
 * the same detail sheet the table rows do.
 */
function NcrCard({
  ncr,
  engineerName,
  onOpen,
}: {
  ncr: Ncr;
  engineerName?: string;
  onOpen: () => void;
}) {
  return (
    <Card className="gap-0 p-0 transition-shadow active:opacity-80">
      <button
        type="button"
        onClick={onOpen}
        className="focus-visible:ring-ring flex flex-col gap-3 p-4 text-left focus-visible:ring-2 focus-visible:outline-none"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-sm leading-snug font-medium">{ncr.title}</p>
            <p className="text-muted-foreground text-xs">{ncr.ncrNumber}</p>
          </div>
          <NcrStatusBadge status={ncr.status} />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant="outline">{ncrTypeLabels[ncr.type]}</Badge>
          <NcrSeverityBadge severity={ncr.severity} />
          <NcrOverdueBadge ncr={ncr} />
        </div>

        <div className="text-muted-foreground flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs">
          <span className="truncate">{engineerName ?? 'Unassigned'}</span>
          <NcrProjectLink ncr={ncr} />
        </div>

        {/* Labelled here, unlike the table, where the column header says it. */}
        <div className="flex items-baseline gap-1.5">
          <span className="text-muted-foreground text-xs">Target</span>
          <NcrDueDate ncr={ncr} />
        </div>
      </button>
    </Card>
  );
}

/**
 * The project an NCR belongs to, as a link to the project page.
 *
 * The backend resolves it through the inspection the report was raised
 * against, so it is the inspection's project whatever the client sent. A
 * report whose inspection carries no project shows a dash. The click is
 * stopped so it navigates without also opening the row's detail sheet.
 */
function NcrProjectLink({ ncr }: { ncr: Ncr }) {
  if (ncr.projectId == null) {
    return <span className="text-muted-foreground text-sm">&mdash;</span>;
  }
  return (
    <Link
      href={routes.projects.allProjects.detail(ncr.projectId).href}
      onClick={(event) => event.stopPropagation()}
      className="inline-flex max-w-56 items-center gap-1.5 text-sm hover:underline"
    >
      <FolderKanban className="text-muted-foreground size-3.5 shrink-0" />
      <span className="truncate">
        {ncr.projectName ?? `Project #${ncr.projectId}`}
      </span>
    </Link>
  );
}
