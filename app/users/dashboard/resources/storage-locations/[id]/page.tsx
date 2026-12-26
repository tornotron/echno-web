'use client';

import { useParams } from 'next/navigation';
import Link from 'next/link';
import { routes } from '@/nav';
import { Button } from '@/components/shadcn/button';
import { PageHeader, AccessGate } from '@/components/common';
import { Badge } from '@/components/shadcn/badge';
import {
  MapPin,
  Edit,
  Building2,
  Warehouse,
  Home,
  Box,
  CheckCircle2,
  XCircle,
  FolderOpen,
  Package,
  TrendingUp,
  Loader2,
} from 'lucide-react';
import {
  STORAGE_LOCATION_TYPE_LABELS,
  StorageLocationType,
} from '@tornotron/echno-core/storage-locations/types';
import {
  Empty,
  EmptyMedia,
  EmptyHeader,
  EmptyTitle,
  EmptyDescription,
} from '@/components/shadcn/empty';
import { useStorageLocation } from '@tornotron/echno-core/storage-locations/hooks';
import { StorageLocationStockTab } from '@/features/storage-locations/components';
import {
  DetailField,
  DetailFieldGrid,
  DetailSummary,
} from '@/components/shared/detail-summary';
import { StatTile, StatTileGrid } from '@/components/shared/stat-tiles';
import { useCan } from '@/hooks/use-can';
import {
  STORAGE_LOCATION_EDIT_ACCESS,
  STORAGE_LOCATION_READ_ACCESS,
} from '@/nav/access/roles';

function ViewLocationPageContent() {
  // Editing a location is the administrator's alone (echno-backend #853).
  const { allowed: canWrite } = useCan(STORAGE_LOCATION_EDIT_ACCESS);
  const params = useParams();
  const locationId = Number(params.id);

  const { data: location, isLoading } = useStorageLocation(locationId);

  const getLocationIcon = (type: StorageLocationType) => {
    switch (type) {
      case StorageLocationType.GODOWN: {
        return <Warehouse className="h-6 w-6" />;
      }
      case StorageLocationType.HEAD_OFFICE: {
        return <Building2 className="h-6 w-6" />;
      }
      case StorageLocationType.PROJECT_SITE: {
        return <Home className="h-6 w-6" />;
      }
      case StorageLocationType.WAREHOUSE: {
        return <Box className="h-6 w-6" />;
      }
      default: {
        return <MapPin className="h-6 w-6" />;
      }
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-zinc-400" />
      </div>
    );
  }

  if (!location) {
    return (
      <Empty variant="default">
        <EmptyMedia variant="icon">
          <MapPin className="size-6" />
        </EmptyMedia>
        <EmptyHeader>
          <EmptyTitle>Location not found</EmptyTitle>
          <EmptyDescription>
            This record may have been deleted or the link is invalid.
          </EmptyDescription>
        </EmptyHeader>
        <Button asChild variant="outline">
          <Link href={routes.resources.storageLocations.href}>
            Back to Locations
          </Link>
        </Button>
      </Empty>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <PageHeader
        title={location.locationName}
        avatar={
          <div
            className={`rounded-lg p-3 ${getTypeColor(location.locationType)}`}
          >
            {getLocationIcon(location.locationType)}
          </div>
        }
        description={
          <div className="flex gap-2">
            <Badge variant="outline">
              {STORAGE_LOCATION_TYPE_LABELS[location.locationType]}
            </Badge>
            <Badge variant={location.active ? 'default' : 'secondary'}>
              {location.active ? (
                <>
                  <CheckCircle2 className="mr-1 h-3 w-3" /> Active
                </>
              ) : (
                <>
                  <XCircle className="mr-1 h-3 w-3" /> Inactive
                </>
              )}
            </Badge>
          </div>
        }
        actions={
          canWrite ? (
            <Button asChild>
              <Link
                href={
                  routes.resources.storageLocations.detail(location.id).edit
                }
              >
                <Edit className="mr-2 h-4 w-4" />
                Edit Location
              </Link>
            </Button>
          ) : undefined
        }
      />

      <DetailSummary
        title="Location details"
        data-testid="storage-location-details"
        facts={[
          {
            label: 'Type',
            value: STORAGE_LOCATION_TYPE_LABELS[location.locationType],
          },
          { label: 'Project', value: location.projectName },
          { label: 'Address', value: location.address },
        ]}
      >
        <DetailFieldGrid>
          <DetailField label="Address" icon={MapPin}>
            {location.address || 'No address provided'}
          </DetailField>
          {(location.latitude != null || location.longitude != null) && (
            <DetailField label="Coordinates" icon={MapPin}>
              {location.latitude ?? '—'}, {location.longitude ?? '—'}
            </DetailField>
          )}
          <DetailField label="Type" icon={Building2}>
            {STORAGE_LOCATION_TYPE_LABELS[location.locationType]}
          </DetailField>
          {location.projectName && (
            <DetailField label="Project" icon={FolderOpen}>
              {location.projectName}
            </DetailField>
          )}
        </DetailFieldGrid>
      </DetailSummary>

      <StatTileGrid>
        <StatTile
          label="Items Stored"
          icon={Box}
          value={location.storageItemsCount ?? 0}
          hint="total items"
        />
        <StatTile
          label="Total Capacity"
          icon={Package}
          value={location.capacity ?? '—'}
          hint="as recorded"
        />
        <StatTile
          label="Status"
          icon={TrendingUp}
          tone={location.active ? 'green' : 'amber'}
          value={location.active ? 'Active' : 'Inactive'}
          hint={location.active ? 'receiving stock' : 'not receiving stock'}
        />
      </StatTileGrid>

      {/* The stock is what the page is opened for, so it is not behind a tab */}
      <StorageLocationStockTab storageLocationId={locationId} />
    </div>
  );
}

const getTypeColor = (type: StorageLocationType) => {
  switch (type) {
    case StorageLocationType.GODOWN: {
      return 'bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-400';
    }
    case StorageLocationType.HEAD_OFFICE: {
      return 'bg-purple-50 text-purple-700 dark:bg-purple-950 dark:text-purple-400';
    }
    case StorageLocationType.PROJECT_SITE: {
      return 'bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-400';
    }
    case StorageLocationType.WAREHOUSE: {
      return 'bg-orange-50 text-orange-700 dark:bg-orange-950 dark:text-orange-400';
    }
    case StorageLocationType.PROCESSING_PLANT: {
      return 'bg-yellow-50 text-yellow-700 dark:bg-yellow-950 dark:text-yellow-400';
    }
    default: {
      return 'bg-zinc-50 text-zinc-700 dark:bg-zinc-900 dark:text-zinc-400';
    }
  }
};

export default function ViewLocationPage() {
  return (
    <AccessGate
      config={STORAGE_LOCATION_READ_ACCESS}
      subject="view storage locations"
      allowed="roles your organization has given this permission"
      backHref={routes.resources.href}
      backLabel="Back to Resources"
    >
      <ViewLocationPageContent />
    </AccessGate>
  );
}
