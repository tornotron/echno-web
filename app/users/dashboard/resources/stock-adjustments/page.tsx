'use client';

import { StatTile, StatTileGrid } from '@/components/shared/stat-tiles';
import { useCallback, useState, useMemo } from 'react';
import Link from 'next/link';
import { routes } from '@/nav';
import { Button } from '@/components/shadcn/button';
import { PageHeader, ActiveFilterChip, AccessGate } from '@/components/common';
import { useEmployeeFilterFromParams } from '@/hooks/use-employee-filter';
import {
  Settings,
  Plus,
  Loader2,
  Clock,
  FileText,
  TrendingUp,
  TrendingDown,
} from 'lucide-react';
import {
  Empty,
  EmptyErrorMedia,
  EmptyHeader,
  EmptyTitle,
  EmptyDescription,
} from '@/components/shadcn/empty';
import { useStockAdjustments } from '@/hooks/stock-adjustments';
import { StockAdjustmentList } from '@/features/stock-adjustments/components';
import { resolveStampName } from '@/lib/utils/user-reference';
import {
  STOCK_ADJUSTMENT_CREATE_ACCESS,
  STOCK_ADJUSTMENT_READ_ACCESS,
} from '@/nav/access/roles';
import { useCan } from '@/hooks/use-can';

function StockAdjustmentsPageContent() {
  // Reading the list and raising one are separate permissions.
  const { allowed: canCreate } = useCan(STOCK_ADJUSTMENT_CREATE_ACCESS);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [reasonFilter, setReasonFilter] = useState<string>('all');

  const {
    data: stockAdjustments = [],
    isLoading,
    isError,
  } = useStockAdjustments();

  // A `?userId=` link carries only the id, and there is no client-side user
  // directory. The adjustments already loaded carry the name the backend
  // resolved for each stamp, so the chip is worded from those rather than left
  // as `User #<id>`.
  const resolveUserName = useCallback(
    (userId: number) =>
      resolveStampName(
        stockAdjustments.flatMap((a) => [
          { id: a.submittedBy, name: a.submittedByName },
          { id: a.approvedBy, name: a.approvedByName },
          { id: a.rejectedBy, name: a.rejectedByName },
          { id: a.processedBy, name: a.processedByName },
        ]),
        userId
      ),
    [stockAdjustments]
  );

  const { chip, matches: matchesEmployeeFilter } = useEmployeeFilterFromParams({
    rows: stockAdjustments,
    resolveUserName,
    roles: {
      submitter: (a) => a.submittedBy,
      approver: (a) => a.approvedBy,
      rejecter: (a) => a.rejectedBy,
    },
  });

  const filteredAdjustments = useMemo(() => {
    return stockAdjustments.filter((adj) => {
      const matchesSearch =
        adj.adjustmentNumber
          .toLowerCase()
          .includes(searchQuery.toLowerCase()) ||
        adj.lineItems.some((item) =>
          item.description.toLowerCase().includes(searchQuery.toLowerCase())
        ) ||
        adj.locationId?.toString().includes(searchQuery);
      const matchesType = typeFilter === 'all' || adj.type === typeFilter;
      const matchesStatus =
        statusFilter === 'all' || adj.status === statusFilter;
      const matchesReason =
        reasonFilter === 'all' || adj.primaryReason === reasonFilter;
      const matchesEmployee = matchesEmployeeFilter(adj);
      return (
        matchesSearch &&
        matchesType &&
        matchesStatus &&
        matchesReason &&
        matchesEmployee
      );
    });
  }, [
    stockAdjustments,
    searchQuery,
    typeFilter,
    statusFilter,
    reasonFilter,
    matchesEmployeeFilter,
  ]);

  const totalPages = Math.ceil(filteredAdjustments.length / itemsPerPage);
  const safePage = Math.min(currentPage, Math.max(1, totalPages));
  const startIndex = (safePage - 1) * itemsPerPage;
  const paginated = filteredAdjustments.slice(
    startIndex,
    startIndex + itemsPerPage
  );

  const totalAdjustments = stockAdjustments.length;
  const pendingAdjustments = stockAdjustments.filter(
    (a) => a.status === 'pending'
  ).length;
  const positiveVariance = stockAdjustments
    .filter((a) => a.totalVarianceQuantity > 0)
    .reduce((sum, a) => sum + a.totalVarianceQuantity, 0);
  const negativeVariance = Math.abs(
    stockAdjustments
      .filter((a) => a.totalVarianceQuantity < 0)
      .reduce((sum, a) => sum + a.totalVarianceQuantity, 0)
  );

  const hasActiveFilters = Boolean(
    searchQuery ||
    typeFilter !== 'all' ||
    statusFilter !== 'all' ||
    reasonFilter !== 'all'
  );

  const clearFilters = () => {
    setSearchQuery('');
    setTypeFilter('all');
    setStatusFilter('all');
    setReasonFilter('all');
    setCurrentPage(1);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-zinc-400" />
      </div>
    );
  }

  if (isError && stockAdjustments.length === 0) {
    return (
      <Empty variant="default">
        <EmptyErrorMedia>
          <Settings className="size-6" />
        </EmptyErrorMedia>
        <EmptyHeader>
          <EmptyTitle>Failed to load stock adjustments</EmptyTitle>
          <EmptyDescription>
            An unexpected error occurred. Please try again.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title="Stock Adjustments"
        description="Manage stock corrections and adjustments"
        actions={
          canCreate ? (
            <Button asChild className="w-full sm:w-auto">
              <Link href={routes.resources.stockAdjustments.new}>
                <Plus className="mr-2 h-4 w-4" />
                New Adjustment
              </Link>
            </Button>
          ) : undefined
        }
      />

      <StatTileGrid>
        <StatTile
          label="Total Adjustments"
          value={totalAdjustments}
          icon={FileText}
          hint="all time"
        />
        <StatTile
          label="Pending"
          value={pendingAdjustments}
          icon={Clock}
          tone="amber"
          hint="awaiting approval"
        />
        <StatTile
          label="Surplus"
          value={`+${positiveVariance}`}
          icon={TrendingUp}
          tone="green"
          hint="total positive variance"
        />
        <StatTile
          label="Shortage"
          value={`-${negativeVariance}`}
          icon={TrendingDown}
          tone="red"
          hint="total negative variance"
        />
      </StatTileGrid>

      {chip && <ActiveFilterChip {...chip} />}

      <StockAdjustmentList
        paginated={paginated}
        filteredCount={filteredAdjustments.length}
        startIndex={startIndex}
        itemsPerPage={itemsPerPage}
        onItemsPerPageChange={(n) => {
          setItemsPerPage(n);
          setCurrentPage(1);
        }}
        currentPage={safePage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
        hasActiveFilters={hasActiveFilters}
        searchValue={searchQuery}
        onSearchChange={(v) => {
          setSearchQuery(v);
          setCurrentPage(1);
        }}
        typeFilter={typeFilter}
        onTypeChange={(v) => {
          setTypeFilter(v);
          setCurrentPage(1);
        }}
        statusFilter={statusFilter}
        onStatusChange={(v) => {
          setStatusFilter(v);
          setCurrentPage(1);
        }}
        reasonFilter={reasonFilter}
        onReasonChange={(v) => {
          setReasonFilter(v);
          setCurrentPage(1);
        }}
        onClearFilters={clearFilters}
      />
    </div>
  );
}

export default function StockAdjustmentsPage() {
  return (
    <AccessGate
      config={STOCK_ADJUSTMENT_READ_ACCESS}
      subject="view stock adjustments"
      allowed="roles your organization has given this permission"
      backHref={routes.href}
      backLabel="Back to Home"
    >
      <StockAdjustmentsPageContent />
    </AccessGate>
  );
}
