'use client';

import { StatTile, StatTileGrid } from '@/components/shared/stat-tiles';
import { useState } from 'react';
import Link from 'next/link';
import { routes } from '@/nav';
import { Button } from '@/components/shadcn/button';
import { PageHeader, AccessGate } from '@/components/common';
import { MapPin, Plus, Building2, BarChart3, CheckCircle2 } from 'lucide-react';
import { StorageLocationType } from '@tornotron/echno-core/storage-locations/types';
import { useStorageLocations } from '@tornotron/echno-core/storage-locations/hooks';
import { StorageLocationGrid } from '@/features/storage-locations/components';
import { useCan } from '@/hooks/use-can';
import {
  STORAGE_LOCATION_CREATE_ACCESS,
  STORAGE_LOCATION_READ_ACCESS,
} from '@/nav/access/roles';

interface LocationFilters {
  search: string;
  type: StorageLocationType | 'all';
  status: 'all' | 'active' | 'inactive';
}

function LocationsPageContent() {
  // Shaping the list of locations is the administrator's alone
  // (echno-backend #853); the stores tier reads it.
  const { allowed: canWrite } = useCan(STORAGE_LOCATION_CREATE_ACCESS);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(9);
  const [filters, setFilters] = useState<LocationFilters>({
    search: '',
    type: 'all',
    status: 'active',
  });

  const { data: locations = [], isLoading } = useStorageLocations();

  const handleFilterChange = (
    key: keyof LocationFilters,
    value: string | number | boolean
  ) => {
    setFilters({ ...filters, [key]: value });
    setCurrentPage(1);
  };

  const filteredLocations = locations.filter((location) => {
    const matchesSearch =
      location.locationName
        .toLowerCase()
        .includes(filters.search.toLowerCase()) ||
      location.address?.toLowerCase().includes(filters.search.toLowerCase());
    const matchesType =
      filters.type === 'all' || location.locationType === filters.type;
    const matchesStatus =
      filters.status === 'all' ||
      (filters.status === 'active' && location.active) ||
      (filters.status === 'inactive' && !location.active);
    return matchesSearch && matchesType && matchesStatus;
  });

  const totalPages = Math.ceil(filteredLocations.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginated = filteredLocations.slice(
    startIndex,
    startIndex + itemsPerPage
  );

  const totalLocations = locations.length;
  const activeLocations = locations.filter((l) => l.active).length;
  const locationTypes = new Set(locations.map((l) => l.locationType)).size;
  // Capacity is free text with its own unit ("5000 sq ft", "200 t"), so
  // locations cannot be summed; count how many have one recorded instead.
  const withCapacity = locations.filter((l) => l.capacity).length;

  const hasActiveFilters = Boolean(
    filters.search || filters.type !== 'all' || filters.status !== 'all'
  );

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title="Storage Locations"
        description="Manage storage locations and warehouses"
        actions={
          canWrite ? (
            <Button asChild>
              <Link href={routes.resources.storageLocations.new}>
                <Plus className="mr-2 h-4 w-4" />
                Add Location
              </Link>
            </Button>
          ) : undefined
        }
      />

      <StatTileGrid>
        <StatTile
          label="Total Locations"
          value={totalLocations}
          icon={MapPin}
          hint="registered sites"
        />
        <StatTile
          label="Capacity Recorded"
          value={withCapacity}
          icon={BarChart3}
          tone="blue"
          hint="locations with a capacity"
        />
        <StatTile
          label="Location Types"
          value={locationTypes}
          icon={Building2}
          tone="violet"
          hint="distinct types in use"
        />
        <StatTile
          label="Active"
          value={activeLocations}
          icon={CheckCircle2}
          tone="green"
          hint="currently operational"
        />
      </StatTileGrid>

      <StorageLocationGrid
        paginated={paginated}
        filteredCount={filteredLocations.length}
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
        searchValue={filters.search}
        onSearchChange={(v) => handleFilterChange('search', v)}
        typeFilter={filters.type}
        onTypeChange={(v) =>
          handleFilterChange('type', v as StorageLocationType | 'all')
        }
        statusFilter={filters.status}
        onStatusChange={(v) =>
          handleFilterChange('status', v as 'all' | 'active' | 'inactive')
        }
        isLoading={isLoading}
      />
    </div>
  );
}

export default function LocationsPage() {
  return (
    <AccessGate
      config={STORAGE_LOCATION_READ_ACCESS}
      subject="view storage locations"
      allowed="roles your organization has given this permission"
      backHref={routes.href}
      backLabel="Back to Home"
    >
      <LocationsPageContent />
    </AccessGate>
  );
}
