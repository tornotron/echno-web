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
  ShoppingCart,
  FileText,
  CheckCircle2,
  Truck,
} from 'lucide-react';
import {
  usePurchaseOrders,
  usePurchaseOrderStats,
} from '@tornotron/echno-core/purchase-orders/hooks';
import { figureText } from '@/lib/utils/server-figure';
import { PurchaseOrderTable } from '@/features/purchase-orders/components';
import { PurchaseOrderStatus } from '@tornotron/echno-core/purchase-orders/types';
import { AccessGate } from '@/components/common/access-gate';
import {
  PURCHASE_ORDERS_READ_ACCESS,
  PURCHASE_ORDERS_CREATE_ACCESS,
} from '@/nav/access/roles';
import { Can } from '@/components/common/can';

function PurchaseOrdersPageContent() {
  const { data: orders = [], isLoading } = usePurchaseOrders();

  const { chip, matches: matchesEmployeeFilter } = useEmployeeFilterFromParams({
    rows: orders,
    roles: {
      creator: (p) => p.createdBy?.id,
    },
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [projectFilter, setProjectFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return orders.filter((po) => {
      const matchesSearch =
        !searchQuery ||
        po.poNumber.toLowerCase().includes(q) ||
        po.vendorName.toLowerCase().includes(q) ||
        po.projectName?.toLowerCase().includes(q);
      const matchesStatus =
        statusFilter === 'all' || po.status === statusFilter;
      const matchesProject =
        projectFilter === 'all' || po.projectName === projectFilter;
      const matchesEmployee = matchesEmployeeFilter(po);
      return (
        matchesSearch && matchesStatus && matchesProject && matchesEmployee
      );
    });
  }, [orders, searchQuery, statusFilter, projectFilter, matchesEmployeeFilter]);

  const projectOptions = useMemo(() => {
    const names = new Set<string>();
    for (const po of orders) {
      if (po.projectName) names.add(po.projectName);
    }
    return [...names].toSorted();
  }, [orders]);

  const totalPages = Math.ceil(filtered.length / itemsPerPage);
  const safePage = Math.min(currentPage, Math.max(1, totalPages));
  const startIndex = (safePage - 1) * itemsPerPage;
  const paginated = filtered.slice(startIndex, startIndex + itemsPerPage);

  // The header figures are the server's counts over every order the caller
  // can see.
  const figures = usePurchaseOrderStats();
  const byStatus = figures.data?.byStatus;
  const stats = {
    total: figureText(figures.data?.total, figures.isError),
    draft: figureText(byStatus?.[PurchaseOrderStatus.draft], figures.isError),
    approved: figureText(
      byStatus?.[PurchaseOrderStatus.approved],
      figures.isError
    ),
    sentToVendor: figureText(
      byStatus?.[PurchaseOrderStatus.sentToVendor],
      figures.isError
    ),
  };

  const hasActiveFilters =
    !!searchQuery || statusFilter !== 'all' || projectFilter !== 'all';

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
        title="Purchase Orders"
        description="Manage vendor purchase orders"
        actions={
          <Can config={PURCHASE_ORDERS_CREATE_ACCESS}>
            <Button asChild>
              <Link href={routes.resources.purchaseOrders.new}>
                <Plus className="mr-2 h-4 w-4" />
                Create PO
              </Link>
            </Button>
          </Can>
        }
      />

      <StatTileGrid>
        <StatTile
          label="Total POs"
          value={stats.total}
          icon={ShoppingCart}
          tone="blue"
          hint="all time"
        />
        <StatTile
          label="Draft"
          value={stats.draft}
          icon={FileText}
          hint="not submitted"
        />
        <StatTile
          label="Approved"
          value={stats.approved}
          icon={CheckCircle2}
          tone="green"
          hint="ready to dispatch"
        />
        <StatTile
          label="Sent to Vendor"
          value={stats.sentToVendor}
          icon={Truck}
          tone="violet"
          hint="awaiting delivery"
        />
      </StatTileGrid>

      {chip && <ActiveFilterChip {...chip} />}

      <PurchaseOrderTable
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
        statusFilter={statusFilter}
        onStatusChange={(v) => {
          setStatusFilter(v);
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

export default function PurchaseOrdersPage() {
  return (
    <AccessGate
      config={PURCHASE_ORDERS_READ_ACCESS}
      subject="view purchase orders"
      allowed="roles your organization has given this permission"
      backHref={routes.href}
      backLabel="Back to Home"
    >
      <PurchaseOrdersPageContent />
    </AccessGate>
  );
}
