'use client';

import { StatTile, StatTileGrid } from '@/components/shared/stat-tiles';
import { useState, useMemo } from 'react';
import Link from 'next/link';
import { routes } from '@/nav';
import { Button } from '@/components/shadcn/button';
import { PageHeader, ActiveFilterChip } from '@/components/common';
import { useEmployeeFilterFromParams } from '@/hooks/use-employee-filter';
import {
  Activity,
  AlertCircle,
  Cog,
  DollarSign,
  Loader2,
  Wrench,
} from 'lucide-react';
import {
  Empty,
  EmptyErrorMedia,
  EmptyHeader,
  EmptyTitle,
  EmptyDescription,
} from '@/components/shadcn/empty';
import {
  AssetType,
  AssetStatus,
  AssetCondition,
  isMaintenanceDue,
} from '@/types/resource';
import { useAssets } from '@/hooks/assets';
import { useStorageLocations } from '@tornotron/echno-core/storage-locations/hooks';
import { AssetList } from '@/features/assets/components';
import { useCan } from '@/hooks/use-can';
import { ASSET_CREATE_ACCESS } from '@/nav/access/roles';
import { formatRupeesShort } from '@/lib/utils/currency';

export default function AssetsPage() {
  // Registering an asset needs assets:create on the access matrix
  // (echno-backend #914); any member reads the register.
  const { allowed: canCreate } = useCan(ASSET_CREATE_ACCESS);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<AssetType | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<AssetStatus | 'all'>('all');
  const [conditionFilter, setConditionFilter] = useState<
    AssetCondition | 'all'
  >('all');
  const [locationFilter, setLocationFilter] = useState<number | 'all'>('all');
  const [maintenanceDueFilter, setMaintenanceDueFilter] = useState(false);

  const { data: assets = [], isLoading, isError } = useAssets();
  const { data: locations = [] } = useStorageLocations();
  const { chip, matches: matchesEmployeeFilter } = useEmployeeFilterFromParams({
    rows: assets,
    roles: {
      assignee: (a) => a.assignedToId,
    },
  });

  const filteredAssets = useMemo(() => {
    return assets.filter((asset) => {
      const matchesSearch =
        asset.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        asset.assetId.toLowerCase().includes(searchQuery.toLowerCase()) ||
        asset.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        asset.manufacturer?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        asset.model?.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesType = typeFilter === 'all' || asset.type === typeFilter;
      const matchesStatus =
        statusFilter === 'all' || asset.status === statusFilter;
      const matchesCondition =
        conditionFilter === 'all' || asset.condition === conditionFilter;
      const matchesLocation =
        locationFilter === 'all' || asset.locationId === locationFilter;
      const matchesMaintenanceDue =
        !maintenanceDueFilter || isMaintenanceDue(asset);
      const matchesEmployee = matchesEmployeeFilter(asset);
      return (
        matchesSearch &&
        matchesType &&
        matchesStatus &&
        matchesCondition &&
        matchesLocation &&
        matchesMaintenanceDue &&
        matchesEmployee
      );
    });
  }, [
    assets,
    searchQuery,
    typeFilter,
    statusFilter,
    conditionFilter,
    locationFilter,
    maintenanceDueFilter,
    matchesEmployeeFilter,
  ]);

  const totalPages = Math.ceil(filteredAssets.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginated = filteredAssets.slice(startIndex, startIndex + itemsPerPage);

  const totalAssets = assets.length;
  const totalValue = assets.reduce(
    (sum, asset) => sum + (asset.currentValue ?? 0),
    0
  );
  const inUseAssets = assets.filter(
    (asset) => asset.status === 'in-use'
  ).length;
  const maintenanceDueAssets = assets.filter((asset) =>
    isMaintenanceDue(asset)
  ).length;
  const underRepairAssets = assets.filter(
    (asset) => asset.status === 'repair' || asset.status === 'maintenance'
  ).length;

  const hasActiveFilters = Boolean(
    searchQuery ||
    typeFilter !== 'all' ||
    statusFilter !== 'all' ||
    conditionFilter !== 'all' ||
    locationFilter !== 'all' ||
    maintenanceDueFilter
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-zinc-400" />
      </div>
    );
  }

  if (isError) {
    return (
      <Empty variant="default">
        <EmptyErrorMedia>
          <Cog className="size-6" />
        </EmptyErrorMedia>
        <EmptyHeader>
          <EmptyTitle>Failed to load assets</EmptyTitle>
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
        title="Assets"
        description="Track equipment, vehicles, and machinery"
        actions={
          canCreate ? (
            <Button asChild className="w-full sm:w-auto">
              <Link href={routes.resources.assets.new}>
                <Cog className="mr-2 h-4 w-4" />
                Register Asset
              </Link>
            </Button>
          ) : undefined
        }
      />

      <StatTileGrid>
        <StatTile
          label="Total Assets"
          value={totalAssets}
          icon={Cog}
          hint="registered assets"
        />
        <StatTile
          label="Total Value"
          value={formatRupeesShort(totalValue)}
          icon={DollarSign}
          tone="blue"
          hint="current book value"
        />
        <StatTile
          label="In Use"
          value={inUseAssets}
          icon={Activity}
          tone="green"
          hint="currently deployed"
        />
        <StatTile
          label="Maintenance Due"
          value={maintenanceDueAssets}
          icon={AlertCircle}
          tone="amber"
          hint="need servicing"
        />
        <StatTile
          label="Under Repair"
          value={underRepairAssets}
          icon={Wrench}
          tone="red"
          hint="in maintenance"
        />
      </StatTileGrid>

      {chip && <ActiveFilterChip {...chip} />}

      <AssetList
        paginated={paginated}
        filteredCount={filteredAssets.length}
        startIndex={startIndex}
        itemsPerPage={itemsPerPage}
        onItemsPerPageChange={(n) => {
          setItemsPerPage(n);
          setCurrentPage(1);
        }}
        currentPage={currentPage}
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
          setTypeFilter(v as AssetType | 'all');
          setCurrentPage(1);
        }}
        statusFilter={statusFilter}
        onStatusChange={(v) => {
          setStatusFilter(v as AssetStatus | 'all');
          setCurrentPage(1);
        }}
        conditionFilter={conditionFilter}
        onConditionChange={(v) => {
          setConditionFilter(v as AssetCondition | 'all');
          setCurrentPage(1);
        }}
        locationFilter={
          locationFilter === 'all' ? 'all' : locationFilter.toString()
        }
        onLocationChange={(v) => {
          setLocationFilter(v === 'all' ? 'all' : Number.parseInt(v));
          setCurrentPage(1);
        }}
        locations={locations}
        maintenanceDueFilter={maintenanceDueFilter}
        onMaintenanceDueChange={(v) => {
          setMaintenanceDueFilter(v);
          setCurrentPage(1);
        }}
      />
    </div>
  );
}
