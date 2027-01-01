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
  ArrowRightLeft,
  CheckCircle2,
  Clock,
  Package,
} from 'lucide-react';
import { useSiteTransfers } from '@tornotron/echno-core/site-transfers/hooks';
import { TransferTable } from '@/features/site-transfers/components';
import { SiteTransferStatus } from '@tornotron/echno-core/site-transfers/types';
import {
  inTransitMeaning,
  totalInTransit,
} from '@/lib/inventory/site-transfer-legs';
import { AccessGate } from '@/components/common/access-gate';
import {
  SITE_TRANSFER_READ_ACCESS,
  SITE_TRANSFER_CREATE_ACCESS,
} from '@/nav/access/roles';
import { Can } from '@/components/common/can';

function SiteTransfersPageContent() {
  const { data: transfers = [], isLoading } = useSiteTransfers();

  const { chip, matches: matchesEmployeeFilter } = useEmployeeFilterFromParams({
    rows: transfers,
    roles: {
      sender: (row) => row.sendingPerson?.id,
    },
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<SiteTransferStatus | 'all'>(
    'all'
  );
  const [projectFilter, setProjectFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return transfers.filter((t) => {
      const matchesSearch =
        !searchQuery ||
        t.transferNumber.toLowerCase().includes(q) ||
        t.sendingPerson.name.toLowerCase().includes(q) ||
        t.receivingProjectName?.toLowerCase().includes(q) ||
        t.sendingProjectName?.toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'all' || t.status === statusFilter;
      const matchesProject =
        projectFilter === 'all' ||
        t.sendingProjectName === projectFilter ||
        t.receivingProjectName === projectFilter;
      const matchesEmployee = matchesEmployeeFilter(t);
      return (
        matchesSearch && matchesStatus && matchesProject && matchesEmployee
      );
    });
  }, [
    transfers,
    searchQuery,
    statusFilter,
    projectFilter,
    matchesEmployeeFilter,
  ]);

  const projectOptions = useMemo(() => {
    const names = new Set<string>();
    for (const t of transfers) {
      if (t.sendingProjectName) names.add(t.sendingProjectName);
      if (t.receivingProjectName) names.add(t.receivingProjectName);
    }
    return [...names].toSorted();
  }, [transfers]);

  const totalPages = Math.ceil(filtered.length / itemsPerPage);
  const safePage = Math.min(currentPage, Math.max(1, totalPages));
  const startIndex = (safePage - 1) * itemsPerPage;
  const paginated = filtered.slice(startIndex, startIndex + itemsPerPage);

  // Open means dispatched and not yet settled either way, which is exactly the
  // set whose in-transit quantity is still stock on a road; see
  // `inTransitMeaning`, which the transfer page reads the same rule from.
  const open = transfers.filter(
    (t) => inTransitMeaning(t) === 'on-the-lorry'
  ).length;
  const completed = transfers.filter(
    (t) => t.status === SiteTransferStatus.completed
  ).length;

  // Stock that has left one site and has not been recorded at another, summed
  // across every transfer that is still open. echno-backend#660 means an
  // organisation-wide on-hand total is now short by exactly this, which is the
  // truth about material on a lorry but looks like an error to anybody who adds
  // up the sites. Naming the figure is what makes the two agree. A cancelled
  // transfer is excluded: its stock went back to the sender and is on hand
  // there, even though its lines still report what they once had in transit.
  let inTransit = 0;
  for (const transfer of transfers) {
    if (inTransitMeaning(transfer) !== 'on-the-lorry') continue;
    inTransit += totalInTransit(transfer);
  }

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
        title="Site Transfers"
        description="Material transfers between sites and projects"
        actions={
          <Can config={SITE_TRANSFER_CREATE_ACCESS}>
            <Button asChild>
              <Link href={routes.resources.transfers.new}>
                <Plus className="mr-2 h-4 w-4" />
                New Transfer
              </Link>
            </Button>
          </Can>
        }
      />

      <StatTileGrid>
        <StatTile
          label="Total Transfers"
          value={transfers.length}
          icon={ArrowRightLeft}
          tone="blue"
          hint="all time"
        />
        <StatTile
          label="Open"
          value={open}
          icon={Clock}
          tone="amber"
          hint="awaiting confirmation"
        />
        <StatTile
          label="Completed"
          value={completed}
          icon={CheckCircle2}
          tone="green"
          hint="delivered"
        />
        <StatTile
          label="In Transit"
          value={inTransit}
          icon={Package}
          tone="amber"
          hint="counted at neither site"
        />
      </StatTileGrid>

      {chip && <ActiveFilterChip {...chip} />}

      <TransferTable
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
          setStatusFilter(v as SiteTransferStatus | 'all');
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

export default function SiteTransfersPage() {
  return (
    <AccessGate
      config={SITE_TRANSFER_READ_ACCESS}
      subject="view site transfers"
      allowed="roles your organization has given this permission"
      backHref={routes.href}
      backLabel="Back to Home"
    >
      <SiteTransfersPageContent />
    </AccessGate>
  );
}
