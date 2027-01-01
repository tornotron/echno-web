'use client';

import { StatTile, StatTileGrid } from '@/components/shared/stat-tiles';
import { useState } from 'react';
import { PageHeader } from '@/components/common';
import { Button } from '@/components/shadcn/button';
import {
  CheckCircle,
  DollarSign,
  Download,
  FileText,
  Plus,
  TrendingUp,
} from 'lucide-react';
import Link from 'next/link';
import { routes } from '@/nav';
import { useSubContracts, useSubContractStats } from '@/hooks/sub-contracts';
import { figureText } from '@/lib/utils/server-figure';
import { SubContractTable } from '@/features/sub-contracts';
import { useCan } from '@/hooks/use-can';
import { SUB_CONTRACT_CREATE_ACCESS } from '@/nav/access/roles';

/** A rupee amount in crore, to one decimal place. */
const crore = (n: number) => `₹${(n / 10_000_000).toFixed(1)}Cr`;

export default function SubContractsPage() {
  // Creating a sub-contract is the project pair's (echno-backend #853); any
  // member reads them.
  const { allowed: canWrite } = useCan(SUB_CONTRACT_CREATE_ACCESS);
  const { data: contracts = [], isLoading, isError } = useSubContracts();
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
    ...new Set(contracts.map((c) => c.projectName).filter(Boolean)),
  ].toSorted() as string[];

  const filteredContracts = contracts.filter((c) => {
    const matchesSearch =
      c.contractName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.contractId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.contractorName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || c.status === statusFilter;
    const matchesType = typeFilter === 'all' || c.type === typeFilter;
    const matchesProject =
      projectFilter === 'all' || c.projectName === projectFilter;
    return matchesSearch && matchesStatus && matchesType && matchesProject;
  });

  const totalPages = Math.ceil(filteredContracts.length / itemsPerPage);
  const safePage = Math.min(currentPage, Math.max(1, totalPages));
  const startIndex = (safePage - 1) * itemsPerPage;
  const paginatedContracts = filteredContracts.slice(
    startIndex,
    startIndex + itemsPerPage
  );

  // The header figures are the server's, over every sub-contract of the
  // organization. Total value is what is committed: drafts and terminated
  // contracts do not count towards it.
  const figures = useSubContractStats();
  const stats = {
    total: figureText(figures.data?.total, figures.isError),
    active: figureText(figures.data?.active, figures.isError),
    totalValue: figureText(
      figures.data?.committedValue,
      figures.isError,
      crore
    ),
    totalOutstanding: figureText(
      figures.data?.totalDue,
      figures.isError,
      crore
    ),
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title="Sub-Contract Management"
        description="Manage sub-contractor agreements and work orders"
        actions={
          <>
            <Button variant="outline" size="sm">
              <Download className="mr-2 h-4 w-4" />
              Export
            </Button>
            {canWrite && (
              <Button size="sm" asChild>
                <Link href={routes.thirdParty.subContracts.new}>
                  <Plus className="mr-2 h-4 w-4" />
                  New Contract
                </Link>
              </Button>
            )}
          </>
        }
      />

      <StatTileGrid>
        <StatTile
          label="Total Contracts"
          value={stats.total}
          icon={FileText}
          tone="blue"
          hint="All contracts"
        />
        <StatTile
          label="Active Contracts"
          value={stats.active}
          icon={CheckCircle}
          tone="green"
          hint="In progress"
        />
        <StatTile
          label="Total Value"
          value={stats.totalValue}
          icon={TrendingUp}
          tone="violet"
          hint="Contract value"
        />
        <StatTile
          label="Outstanding"
          value={stats.totalOutstanding}
          icon={DollarSign}
          tone="amber"
          hint="Pending payments"
        />
      </StatTileGrid>

      <SubContractTable
        paginated={paginatedContracts}
        filteredCount={filteredContracts.length}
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
