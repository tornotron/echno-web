'use client';

import { StatTile, StatTileGrid } from '@/components/shared/stat-tiles';
import { useState, useMemo } from 'react';
import Link from 'next/link';
import { routes } from '@/nav';
import { Button } from '@/components/shadcn/button';
import { PageHeader, ActiveFilterChip } from '@/components/common';
import { useEmployeeFilterFromParams } from '@/hooks/use-employee-filter';
import {
  Plus,
  Loader2,
  Receipt,
  CalendarDays,
  IndianRupee,
  ShoppingCart,
} from 'lucide-react';
import { useGRNs } from '@tornotron/echno-core/grn/hooks';
import { GoodsReceiptTable } from '@/features/grn/components';
import { AccessGate } from '@/components/common/access-gate';
import {
  GOODS_RECEIPTS_READ_ACCESS,
  GOODS_RECEIPTS_CREATE_ACCESS,
} from '@/nav/access/roles';
import { Can } from '@/components/common/can';

function GoodsReceiptsPageContent() {
  const { data: grns = [], isLoading } = useGRNs();

  const { chip, matches: matchesEmployeeFilter } = useEmployeeFilterFromParams({
    rows: grns,
    roles: {
      receiver: (g) => g.receivedBy?.id,
    },
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [projectFilter, setProjectFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return grns.filter(
      (grn) =>
        (!searchQuery ||
          grn.grnNumber.toLowerCase().includes(q) ||
          grn.vendorName.toLowerCase().includes(q) ||
          grn.purchaseOrderNumber?.toLowerCase().includes(q) ||
          grn.projectName?.toLowerCase().includes(q)) &&
        (projectFilter === 'all' || grn.projectName === projectFilter) &&
        matchesEmployeeFilter(grn)
    );
  }, [grns, searchQuery, projectFilter, matchesEmployeeFilter]);

  const projectOptions = useMemo(() => {
    const names = new Set<string>();
    for (const g of grns) {
      if (g.projectName) names.add(g.projectName);
    }
    return [...names].toSorted();
  }, [grns]);

  const totalPages = Math.ceil(filtered.length / itemsPerPage);
  const safePage = Math.min(currentPage, Math.max(1, totalPages));
  const startIndex = (safePage - 1) * itemsPerPage;
  const paginated = filtered.slice(startIndex, startIndex + itemsPerPage);

  const now = new Date();
  const thisMonth = grns.filter((g) => {
    const d = new Date(g.receivedOn);
    return (
      d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
    );
  });
  const totalInvoice = grns.reduce((sum, g) => sum + (g.invoiceAmount ?? 0), 0);
  const withPO = grns.filter((g) => !!g.purchaseOrderId).length;

  const hasActiveFilters = !!searchQuery || projectFilter !== 'all';

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-zinc-400" />
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title="Goods Receipts"
        description="Manage goods received notes"
        actions={
          <Can config={GOODS_RECEIPTS_CREATE_ACCESS}>
            <Button asChild>
              <Link href={routes.resources.goodsReceipts.new}>
                <Plus className="mr-2 h-4 w-4" />
                Record GRN
              </Link>
            </Button>
          </Can>
        }
      />

      <StatTileGrid>
        <StatTile
          label="Total GRNs"
          value={grns.length}
          icon={Receipt}
          tone="blue"
          hint="all time"
        />
        <StatTile
          label="This Month"
          value={thisMonth.length}
          icon={CalendarDays}
          tone="green"
          hint="current month"
        />
        <StatTile
          label="Linked to PO"
          value={withPO}
          icon={ShoppingCart}
          tone="violet"
          hint="have a purchase order"
        />
        <StatTile
          label="Invoice Value"
          value={
            totalInvoice > 0 ? `₹${totalInvoice.toLocaleString('en-IN')}` : '—'
          }
          icon={IndianRupee}
          tone="amber"
          hint="total billed"
        />
      </StatTileGrid>

      {chip && <ActiveFilterChip {...chip} />}

      <GoodsReceiptTable
        paginated={paginated}
        filteredCount={filtered.length}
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
        projectFilter={projectFilter}
        onProjectChange={(v) => {
          setProjectFilter(v);
          setCurrentPage(1);
        }}
        projectOptions={projectOptions}
      />
    </div>
  );
}

export default function GoodsReceiptsPage() {
  return (
    <AccessGate
      config={GOODS_RECEIPTS_READ_ACCESS}
      subject="view goods receipts"
      allowed="roles your organization has given this permission"
      backHref={routes.href}
      backLabel="Back to Home"
    >
      <GoodsReceiptsPageContent />
    </AccessGate>
  );
}
