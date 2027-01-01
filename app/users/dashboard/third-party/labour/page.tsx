'use client';

import { StatTile, StatTileGrid } from '@/components/shared/stat-tiles';
import { useState } from 'react';
import { PageHeader, AccessGate } from '@/components/common';
import { Button } from '@/components/shadcn/button';
import {
  Download,
  Plus,
  Users,
  UserCheck,
  DollarSign,
  TrendingUp,
} from 'lucide-react';
import Link from 'next/link';
import { routes } from '@/nav';
import { useLabour, useLabourStats } from '@tornotron/echno-core/labour/hooks';
import { figureText } from '@/lib/utils/server-figure';
import { LabourTable } from '@/features/labour';
import { LABOUR_CREATE_ACCESS, LABOUR_READ_ACCESS } from '@/nav/access/roles';
import { useCan } from '@/hooks/use-can';

function LabourPageContent() {
  const { allowed: canCreate } = useCan(LABOUR_CREATE_ACCESS);
  const { data: labour = [], isLoading, isError } = useLabour();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [projectFilter, setProjectFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  const hasActiveFilters =
    statusFilter !== 'all' ||
    typeFilter !== 'all' ||
    projectFilter !== 'all' ||
    searchQuery !== '';

  const uniqueProjects = [
    ...new Set(
      labour
        .map((l) => l.currentProjectName)
        .filter((p): p is string => p !== undefined && p !== null)
    ),
  ].toSorted();

  const filteredLabour = labour.filter((l) => {
    const matchesSearch =
      (l.fullName ?? '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (l.labourId ?? '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (l.specialization ?? '')
        .toLowerCase()
        .includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || l.status === statusFilter;
    const matchesType = typeFilter === 'all' || l.employmentType === typeFilter;
    const matchesProject =
      projectFilter === 'all' || l.currentProjectName === projectFilter;
    return matchesSearch && matchesStatus && matchesType && matchesProject;
  });

  const totalPages = Math.ceil(filteredLabour.length / itemsPerPage);
  const safePage = Math.min(currentPage, Math.max(1, totalPages));
  const startIndex = (safePage - 1) * itemsPerPage;
  const paginatedLabour = filteredLabour.slice(
    startIndex,
    startIndex + itemsPerPage
  );

  // Head counts are the server's, over every labour record of the
  // organization.
  const figures = useLabourStats();
  const stats = {
    total: figureText(figures.data?.total, figures.isError),
    active: figureText(figures.data?.active, figures.isError),
    totalDue: labour.reduce((sum, l) => sum + (l.totalDue ?? 0), 0),
    onLeave: figureText(figures.data?.onLeave, figures.isError),
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title="Labour Management"
        description="Manage daily wage workers and contract labour"
        actions={
          <>
            <Button variant="outline" size="sm">
              <Download className="mr-2 h-4 w-4" />
              Export
            </Button>
            {canCreate && (
              <Button size="sm" asChild>
                <Link href={routes.thirdParty.labour.new}>
                  <Plus className="mr-2 h-4 w-4" />
                  Add Labour
                </Link>
              </Button>
            )}
          </>
        }
      />

      <StatTileGrid>
        <StatTile
          label="Total Labour"
          value={stats.total}
          icon={Users}
          tone="violet"
          hint="Registered workers"
        />
        <StatTile
          label="Active Workers"
          value={stats.active}
          icon={UserCheck}
          tone="green"
          hint="Currently working"
        />
        <StatTile
          label="Total Outstanding"
          value={`₹${stats.totalDue.toLocaleString()}`}
          icon={DollarSign}
          tone="amber"
          hint="Pending payments"
        />
        <StatTile
          label="On Leave"
          value={stats.onLeave}
          icon={TrendingUp}
          tone="amber"
          hint="Currently absent"
        />
      </StatTileGrid>

      <LabourTable
        paginated={paginatedLabour}
        filteredCount={filteredLabour.length}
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
        isLoading={isLoading}
        isError={isError}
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
        typeFilter={typeFilter}
        onTypeChange={(v) => {
          setTypeFilter(v);
          setCurrentPage(1);
        }}
        projectFilter={projectFilter}
        onProjectChange={(v) => {
          setProjectFilter(v);
          setCurrentPage(1);
        }}
        projectOptions={uniqueProjects}
      />
    </div>
  );
}

export default function LabourPage() {
  return (
    <AccessGate
      config={LABOUR_READ_ACCESS}
      subject="view labour records"
      allowed="roles your organization has given this permission"
      backHref={routes.href}
      backLabel="Back to Home"
    >
      <LabourPageContent />
    </AccessGate>
  );
}
