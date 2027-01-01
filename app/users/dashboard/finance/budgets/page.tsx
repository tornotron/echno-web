'use client';

import { StatTile, StatTileGrid } from '@/components/shared/stat-tiles';
import { useMemo } from 'react';
import Link from 'next/link';
import { useQueries } from '@tanstack/react-query';
import { routes } from '@/nav';
import { PageHeader } from '@/components/common';
import { Card, CardContent } from '@/components/shadcn/card';
import { Badge } from '@/components/shadcn/badge';
import { Skeleton } from '@/components/shadcn/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/shadcn/table';
import { Wallet, AlertTriangle, PieChart } from 'lucide-react';
import { useProjects } from '@tornotron/echno-core/project/hooks';
import { financeKeys } from '@tornotron/echno-core/finance/hooks';
import { financeProjectBudgetService } from '@tornotron/echno-core/finance-project-budget/services';
import type { ProjectCostControl } from '@tornotron/echno-core/finance/types';
import { formatBudgetAmount } from '@/features/project-budget/utils/format';
import { AccessGate } from '@/components/common/access-gate';
import { FINANCE_LEDGER_ACCESS } from '@/nav/access/roles';

interface ProjectBudgetRow {
  projectId: number;
  projectName: string;
  allocated: number;
  committed: number;
  spent: number;
  remaining: number;
  overBudget: boolean;
  isError: boolean;
}

function BudgetsPageContent() {
  const {
    data: projects = [],
    isLoading: projectsLoading,
    isError: projectsError,
  } = useProjects();

  // One cost-control roll-up per project, fetched in parallel. The queries reuse
  // the same key + service the per-project Budget tab uses, so the cache is
  // shared and drilling into a project reads from an already-warm entry.
  const costControlQueries = useQueries({
    queries: projects.map((project) => ({
      queryKey: financeKeys.projectCostControl(project.id),
      queryFn: () => financeProjectBudgetService.getCostControl(project.id),
      enabled: projects.length > 0,
      staleTime: 60_000,
    })),
  });

  const costControlLoading = costControlQueries.some((q) => q.isLoading);
  const isLoading =
    projectsLoading || (projects.length > 0 && costControlLoading);

  // costControlQueries is a fresh array each render, so the memo below depends on
  // the projects and on this snapshot of when each query last settled instead.
  const costControlSettledAt = costControlQueries
    .map((q) => q.dataUpdatedAt)
    .join(',');

  const rows: ProjectBudgetRow[] = useMemo(() => {
    return projects.map((project, index) => {
      const query = costControlQueries[index];
      const report = query?.data as ProjectCostControl | undefined;
      const totals = report?.totals;
      const allocated = totals?.allocated ?? 0;
      const committed = totals?.committed ?? 0;
      const spent = totals?.spent ?? 0;
      const remaining = totals?.remaining ?? 0;

      return {
        projectId: project.id,
        projectName: project.projectName,
        allocated,
        committed,
        spent,
        remaining,
        overBudget: (totals?.overBudget ?? false) || remaining < 0,
        isError: query?.isError ?? false,
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projects, costControlSettledAt]);

  const orgTotals = useMemo(() => {
    const totals = { allocated: 0, committed: 0, spent: 0, remaining: 0 };
    for (const row of rows) {
      totals.allocated += row.allocated;
      totals.committed += row.committed;
      totals.spent += row.spent;
      totals.remaining += row.remaining;
    }
    return totals;
  }, [rows]);

  const overBudgetCount = rows.filter((row) => row.overBudget).length;

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title="Budgets"
        description="Per-project budget allocation, commitment, and spend across the organization"
      />

      {/* Summary */}
      <StatTileGrid>
        <StatTile
          label="Projects"
          value={projects.length}
          icon={PieChart}
          hint="with budgets"
        />
        <StatTile
          label="Total Allocated"
          value={formatBudgetAmount(orgTotals.allocated)}
          icon={Wallet}
          hint="across projects"
        />
        <StatTile
          label="Total Spent"
          value={formatBudgetAmount(orgTotals.spent)}
          icon={Wallet}
          hint="committed and settled"
        />
        <StatTile
          label="Over Budget"
          value={overBudgetCount}
          icon={AlertTriangle}
          tone="red"
          hint="projects"
        />
      </StatTileGrid>

      <Card>
        <CardContent>
          {isLoading && (
            <div className="space-y-3">
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
            </div>
          )}

          {!isLoading && projectsError && (
            <p className="text-destructive text-sm">
              Failed to load projects. Please try again.
            </p>
          )}

          {!isLoading && !projectsError && rows.length === 0 && (
            <p className="text-muted-foreground py-10 text-center text-sm">
              No project budgets yet. Create a project and allocate a budget in
              its Budget tab to see it here.
            </p>
          )}

          {!isLoading && !projectsError && rows.length > 0 && (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="min-w-[200px]">Project</TableHead>
                    <TableHead className="min-w-[120px] text-right">
                      Allocated
                    </TableHead>
                    <TableHead className="min-w-[120px] text-right">
                      Committed
                    </TableHead>
                    <TableHead className="min-w-[120px] text-right">
                      Spent
                    </TableHead>
                    <TableHead className="min-w-[120px] text-right">
                      Remaining
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((row) => (
                    <TableRow key={row.projectId}>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          <Link
                            href={
                              routes.projects.allProjects.detail(row.projectId)
                                .href
                            }
                            className="hover:text-primary hover:underline"
                          >
                            {row.projectName}
                          </Link>
                          {row.overBudget && (
                            <Badge variant="destructive" className="text-xs">
                              Over budget
                            </Badge>
                          )}
                          {row.isError && (
                            <span className="text-muted-foreground text-xs">
                              unavailable
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatBudgetAmount(row.allocated)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatBudgetAmount(row.committed)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatBudgetAmount(row.spent)}
                      </TableCell>
                      <TableCell
                        className={
                          row.overBudget
                            ? 'text-right font-semibold text-red-600 tabular-nums dark:text-red-400'
                            : 'text-right text-emerald-600 tabular-nums dark:text-emerald-400'
                        }
                      >
                        {formatBudgetAmount(row.remaining)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
                <TableFooter>
                  <TableRow className="font-semibold">
                    <TableCell>Total</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatBudgetAmount(orgTotals.allocated)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatBudgetAmount(orgTotals.committed)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatBudgetAmount(orgTotals.spent)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatBudgetAmount(orgTotals.remaining)}
                    </TableCell>
                  </TableRow>
                </TableFooter>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function BudgetsPage() {
  return (
    <AccessGate
      config={FINANCE_LEDGER_ACCESS}
      subject="view budgets"
      allowed="roles your organization has given this permission"
      backHref={routes.finance.href}
      backLabel="Back to Finance"
    >
      <BudgetsPageContent />
    </AccessGate>
  );
}
