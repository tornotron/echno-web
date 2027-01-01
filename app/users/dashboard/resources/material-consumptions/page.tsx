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
  FlameKindling,
  CalendarDays,
  Package,
  BarChart3,
} from 'lucide-react';
import { ConsumptionTable } from '@/features/material-consumptions/components';
import { ConsumptionType } from '@tornotron/echno-core/materials/types';
import { useAllMaterialConsumptions } from '@tornotron/echno-core/material-consumption/hooks';
import { AccessGate } from '@/components/common/access-gate';
import {
  MATERIAL_CONSUMPTION_READ_ACCESS,
  MATERIAL_CONSUMPTION_CREATE_ACCESS,
} from '@/nav/access/roles';
import { Can } from '@/components/common/can';

function MaterialConsumptionsPageContent() {
  const { data: consumptions = [], isLoading } = useAllMaterialConsumptions();

  const { chip, matches: matchesEmployeeFilter } = useEmployeeFilterFromParams({
    rows: consumptions,
    roles: {
      creator: (row) => row.createdBy?.id,
    },
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<ConsumptionType | 'all'>('all');
  const [projectFilter, setProjectFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return consumptions.filter((c) => {
      const matchesSearch =
        !searchQuery ||
        c.materialName.toLowerCase().includes(q) ||
        c.projectName?.toLowerCase().includes(q) ||
        c.taskTitle?.toLowerCase().includes(q) ||
        c.createdBy.name.toLowerCase().includes(q);
      const matchesType =
        typeFilter === 'all' || c.consumptionType === typeFilter;
      const matchesProject =
        projectFilter === 'all' || c.projectName === projectFilter;
      const matchesEmployee = matchesEmployeeFilter(c);
      return matchesSearch && matchesType && matchesProject && matchesEmployee;
    });
  }, [
    consumptions,
    searchQuery,
    typeFilter,
    projectFilter,
    matchesEmployeeFilter,
  ]);

  const projectOptions = useMemo(() => {
    const names = new Set<string>();
    for (const c of consumptions) {
      if (c.projectName) names.add(c.projectName);
    }
    return [...names].toSorted();
  }, [consumptions]);

  const totalPages = Math.ceil(filtered.length / itemsPerPage);
  const safePage = Math.min(currentPage, Math.max(1, totalPages));
  const startIndex = (safePage - 1) * itemsPerPage;
  const paginated = filtered.slice(startIndex, startIndex + itemsPerPage);

  const now = new Date();
  const thisMonth = consumptions.filter((c) => {
    const d = new Date(c.consumptionDate);
    return (
      d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
    );
  });
  const totalQty = consumptions.reduce((sum, c) => sum + c.quantity, 0);
  const uniqueMaterials = new Set(consumptions.map((c) => c.materialId)).size;

  const hasActiveFilters =
    !!searchQuery || typeFilter !== 'all' || projectFilter !== 'all';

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
        title="Material Consumptions"
        description="Track material usage across projects and tasks"
        actions={
          <Can config={MATERIAL_CONSUMPTION_CREATE_ACCESS}>
            <Button asChild>
              <Link href={routes.resources.materialConsumptions.new}>
                <Plus className="mr-2 h-4 w-4" />
                Record Consumption
              </Link>
            </Button>
          </Can>
        }
      />

      <StatTileGrid>
        <StatTile
          label="Total Records"
          value={consumptions.length}
          icon={FlameKindling}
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
          label="Materials Used"
          value={uniqueMaterials}
          icon={Package}
          tone="violet"
          hint="distinct materials"
        />
        <StatTile
          label="Total Quantity"
          value={totalQty}
          icon={BarChart3}
          tone="amber"
          hint="units consumed"
        />
      </StatTileGrid>

      {chip && <ActiveFilterChip {...chip} />}

      <ConsumptionTable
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
        typeFilter={typeFilter}
        onTypeChange={(v) => {
          setTypeFilter(v as ConsumptionType | 'all');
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

export default function MaterialConsumptionsPage() {
  return (
    <AccessGate
      config={MATERIAL_CONSUMPTION_READ_ACCESS}
      subject="view material consumption"
      allowed="roles your organization has given this permission"
      backHref={routes.href}
      backLabel="Back to Home"
    >
      <MaterialConsumptionsPageContent />
    </AccessGate>
  );
}
