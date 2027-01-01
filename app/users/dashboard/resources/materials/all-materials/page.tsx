'use client';

import { StatTile, StatTileGrid } from '@/components/shared/stat-tiles';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { routes } from '@/nav';
import { Button } from '@/components/shadcn/button';
import { PageHeader } from '@/components/common';
import {
  Package,
  Plus,
  Tag,
  Ruler,
  WarehouseIcon,
  Loader2,
} from 'lucide-react';
import { useMaterials } from '@tornotron/echno-core/materials/hooks';
import { MATERIAL_UNITS } from '@/features/materials/components/material-unit-selector';
import { MaterialList } from '@/features/materials/components';
import { useMaterialsSummary } from '@/features/materials/hooks/use-materials-summary';
import {
  stockValueCaption,
  unavailableCaption,
} from '@/features/materials/lib/stock-summary-captions';
import { AccessGate } from '@/components/common/access-gate';
import {
  MATERIALS_READ_ACCESS,
  MATERIALS_CREATE_ACCESS,
} from '@/nav/access/roles';
import { Can } from '@/components/common/can';
import { formatRupeesShort } from '@/lib/utils/currency';

const UNIT_FILTER_OPTIONS = [
  { value: 'all', label: 'All Units' },
  ...MATERIAL_UNITS.flatMap((g) =>
    g.units.map((u) => ({ value: u.value, label: u.label }))
  ),
];

function AllMaterialsPageContent() {
  const { data: materials = [], isLoading, isError } = useMaterials();

  // Three of the four tiles are the server's totals, summed in the
  // database over the whole organization. None of them can be worked out
  // from `materials`: that array is GET /materials/web, which stops at 500
  // rows, so a length is 500 however large the catalogue is, a reduce over
  // stockValue is the value of 500 holdings, and a Set of units counts
  // only the units those 500 happen to be held in. All three fail short,
  // which is the direction nobody checks. The scope is the organization,
  // matching the unscoped useMaterials list this page shows: there is no
  // project in the route and no project picker on the screen.
  const {
    materialCount,
    distinctUnits,
    totalStockValue,
    unvaluedHoldingCount,
    holdsWholeCatalogue,
    isLoading: isSummaryLoading,
  } = useMaterialsSummary(materials.length);

  const [searchQuery, setSearchQuery] = useState('');
  const [unitFilter, setUnitFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  const filteredMaterials = useMemo(() => {
    return materials.filter((m) => {
      const matchesSearch =
        m.materialName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (m.sku ?? '').toLowerCase().includes(searchQuery.toLowerCase());
      const matchesUnit =
        unitFilter === 'all' ||
        m.unit.toLowerCase() === unitFilter.toLowerCase();
      return matchesSearch && matchesUnit;
    });
  }, [materials, searchQuery, unitFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredMaterials.length / itemsPerPage)
  );
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * itemsPerPage;
  const paginated = filteredMaterials.slice(
    startIndex,
    startIndex + itemsPerPage
  );

  const hasActiveFilters = Boolean(searchQuery || unitFilter !== 'all');

  // Materials on hand carrying a SKU. The only tile still counted in the
  // browser, because the summary endpoint totals no SKUs, so it says what
  // it counted whenever those rows are not the whole catalogue.
  const withSku = materials.filter((m) => m.sku).length;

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
        title="All Materials"
        description="Browse and manage all materials in your inventory"
        actions={
          <Can config={MATERIALS_CREATE_ACCESS}>
            <Button asChild className="w-full sm:w-auto">
              <Link href={routes.resources.materials.new}>
                <Plus className="mr-2 h-4 w-4" />
                Add Material
              </Link>
            </Button>
          </Can>
        }
      />

      <StatTileGrid>
        <StatTile
          label="Total Materials"
          value={materialCount ?? '—'}
          icon={Package}
          hint={
            materialCount === undefined
              ? unavailableCaption(isSummaryLoading)
              : 'across all categories'
          }
        />
        <StatTile
          label="Stock Value"
          value={
            totalStockValue === undefined
              ? '—'
              : formatRupeesShort(totalStockValue)
          }
          icon={WarehouseIcon}
          tone="blue"
          hint={stockValueCaption({
            totalStockValue,
            unvaluedHoldingCount,
            isLoading: isSummaryLoading,
          })}
        />
        <StatTile
          label="Unique Units"
          value={distinctUnits ?? '—'}
          icon={Ruler}
          tone="green"
          hint={
            distinctUnits === undefined
              ? unavailableCaption(isSummaryLoading)
              : 'unit types in use'
          }
        />
        <StatTile
          label="With SKU"
          value={withSku}
          icon={Tag}
          tone="amber"
          hint={
            holdsWholeCatalogue
              ? 'have SKU assigned'
              : `of the ${materials.length} loaded`
          }
        />
      </StatTileGrid>

      <MaterialList
        paginated={paginated}
        filteredCount={filteredMaterials.length}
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
        unitFilter={unitFilter}
        onUnitChange={(v) => {
          setUnitFilter(v);
          setCurrentPage(1);
        }}
        unitFilterOptions={UNIT_FILTER_OPTIONS}
        isError={isError}
      />
    </div>
  );
}

export default function AllMaterialsPage() {
  return (
    <AccessGate
      config={MATERIALS_READ_ACCESS}
      subject="view materials"
      allowed="roles your organization has given this permission"
      backHref={routes.href}
      backLabel="Back to Home"
    >
      <AllMaterialsPageContent />
    </AccessGate>
  );
}
