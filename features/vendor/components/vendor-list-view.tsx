'use client';

import { StatTile, StatTileGrid } from '@/components/shared/stat-tiles';
import { Building2, TrendingUp, DollarSign, ShoppingCart } from 'lucide-react';
import { useVendorStats } from '@tornotron/echno-core/vendor/hooks';
import { figureText } from '@/lib/utils/server-figure';
import type { Vendor } from '@tornotron/echno-core/vendor/types';
import { VendorTable } from './vendor-table';
import { formatRupeesShort } from '@/lib/utils/currency';

interface VendorListViewProps {
  vendors: Vendor[];
  isLoading: boolean;
  isError: boolean;
  error?: Error | null;
  pageNo: number;
  pageSize: number;
  onPageChange: (p: number) => void;
  onRetry: () => void;
  search: string;
  onSearchChange: (v: string) => void;
  statusFilter: string;
  onStatusFilterChange: (v: string) => void;
  typeFilter: string;
  onTypeFilterChange: (v: string) => void;
}

export function VendorListView({
  vendors,
  isLoading,
  isError,
  error,
  pageNo,
  pageSize,
  onPageChange,
  onRetry,
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  typeFilter,
  onTypeFilterChange,
}: VendorListViewProps) {
  const filtered = vendors.filter((v) => {
    const q = search.toLowerCase();
    return (
      (v.name.toLowerCase().includes(q) || v.email.toLowerCase().includes(q)) &&
      (statusFilter === 'all' || v.status === statusFilter) &&
      (typeFilter === 'all' || v.type === typeFilter)
    );
  });

  // The header figures are the server's: every vendor of the organization,
  // and the money on the orders and payables the caller can see.
  const figures = useVendorStats();
  const failed = figures.isError;
  const stats = {
    total: figureText(figures.data?.total, failed),
    active: figureText(figures.data?.active, failed),
    totalPurchase: figureText(
      figures.data ? figures.data.purchaseValue : undefined,
      failed,
      formatRupeesShort
    ),
    totalOutstanding: figureText(
      figures.data ? figures.data.outstanding : undefined,
      failed,
      formatRupeesShort
    ),
  };

  return (
    <>
      <StatTileGrid>
        <StatTile
          label="Total Vendors"
          value={stats.total}
          icon={Building2}
          tone="blue"
          hint="Registered vendors"
        />
        <StatTile
          label="Active Vendors"
          value={stats.active}
          icon={TrendingUp}
          tone="green"
          hint="Currently active"
        />
        <StatTile
          label="Total Purchase"
          value={stats.totalPurchase}
          icon={ShoppingCart}
          tone="violet"
          hint="Lifetime value"
        />
        <StatTile
          label="Outstanding"
          value={stats.totalOutstanding}
          icon={DollarSign}
          tone="amber"
          hint="Pending payments"
        />
      </StatTileGrid>

      <VendorTable
        vendors={filtered}
        isLoading={isLoading}
        isError={isError}
        error={error}
        pageNo={pageNo}
        pageSize={pageSize}
        onPageChange={onPageChange}
        onRetry={onRetry}
        searchValue={search}
        onSearchChange={onSearchChange}
        statusFilter={statusFilter}
        onStatusFilterChange={onStatusFilterChange}
        typeFilter={typeFilter}
        onTypeFilterChange={onTypeFilterChange}
      />
    </>
  );
}
