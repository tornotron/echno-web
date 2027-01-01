'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { routes } from '@/nav';
import { employeeFilterHref } from '@/hooks/use-employee-filter';
import { format } from 'date-fns';
import { Button } from '@/components/shadcn/button';
import { PageHeader } from '@/components/common';
import { Badge } from '@/components/shadcn/badge';
import {
  DetailField,
  DetailFieldGrid,
  DetailSummary,
} from '@/components/shared/detail-summary';
import {
  StatTile,
  StatTileGrid,
  type StatTone,
} from '@/components/shared/stat-tiles';
import {
  Cog,
  Edit,
  Trash2,
  MapPin,
  Calendar,
  DollarSign,
  Wrench,
  Shield,
  Fuel,
  Clock,
  AlertCircle,
  CheckCircle2,
  TrendingDown,
  FileText,
  Truck,
  User,
  Building2,
  TrendingUp,
} from 'lucide-react';
import {
  Empty,
  EmptyMedia,
  EmptyHeader,
  EmptyTitle,
  EmptyDescription,
} from '@/components/shadcn/empty';
import {
  assetStatusLabels,
  assetConditionLabels,
  assetTypeLabels,
  getAssetStatusBadgeColor,
  getAssetConditionBadgeColor,
  calculateUtilization,
  calculateDepreciation,
  isMaintenanceDue,
} from '@/types/resource';
import { useAsset, useDeleteAsset } from '@/hooks/assets';
import { getErrorMessage } from '@tornotron/echno-core';
import { ConfirmDialog } from '@/features/access/components/confirm-dialog';
import { toast } from '@/lib/styles/toast-styles';
import {
  AssetDocumentsDialog,
  AssetInTransitNotice,
  AssetMovementHistory,
} from '@/features/assets/components';
import { useCan } from '@/hooks/use-can';
import {
  ASSET_DELETE_ACCESS,
  ASSET_EDIT_ACCESS,
  ASSET_READ_ACCESS,
  SITE_TRANSFER_CREATE_ACCESS,
} from '@/nav/access/roles';
import { formatRupeesShort } from '@/lib/utils/currency';

// The original getStatusColor function was not used.
// The instruction implies using a helper from outside, and getAssetStatusBadgeColor is already imported.
// So, we remove the local getStatusColor and ensure getAssetStatusBadgeColor is used where appropriate.
// The provided snippet for `getStatusColor` definition was malformed, so assuming the intent was to remove it.

const getUtilizationTone = (utilization: number): StatTone => {
  if (utilization >= 80) return 'red';
  if (utilization >= 40) return 'amber';
  return 'green';
};

export default function AssetDetailPage() {
  // Changing and removing an asset need assets:edit and assets:delete on the
  // access matrix (echno-backend #914); any member reads it.
  const { allowed: canEdit } = useCan(ASSET_EDIT_ACCESS);
  const { allowed: canDelete } = useCan(ASSET_DELETE_ACCESS);
  // Moving an asset to another site is raising a site transfer,
  // site-transfers:create.
  const { allowed: canTransfer } = useCan(SITE_TRANSFER_CREATE_ACCESS);
  // The asset's documents are read under assets:read.
  const { allowed: canReadDocuments } = useCan(ASSET_READ_ACCESS);
  const [showingDocuments, setShowingDocuments] = useState(false);
  const params = useParams();
  const router = useRouter();
  const assetId = Number.parseInt(params.id as string);
  const { data: asset } = useAsset(assetId);

  const [now] = useState(() => Date.now());

  const daysUntilMaintenance = asset?.nextMaintenanceDate
    ? Math.floor(
        (asset.nextMaintenanceDate.getTime() - now) / (1000 * 60 * 60 * 24)
      )
    : null;

  const deleteAsset = useDeleteAsset();
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const handleDelete = async () => {
    try {
      await deleteAsset.mutateAsync(assetId);
      toast.success('Asset deleted');
      router.push(routes.resources.assets.href);
    } catch (error) {
      setConfirmingDelete(false);
      // The server refuses an asset with recorded movements and says why.
      toast.error('Failed to delete asset', {
        description: getErrorMessage(error),
      });
    }
  };

  if (!asset) {
    return (
      <Empty variant="default">
        <EmptyMedia variant="icon">
          <Cog className="size-6" />
        </EmptyMedia>
        <EmptyHeader>
          <EmptyTitle>Asset not found</EmptyTitle>
          <EmptyDescription>
            This record may have been deleted or the link is invalid.
          </EmptyDescription>
        </EmptyHeader>
        <Button asChild variant="outline">
          <Link href={routes.resources.assets.href}>Back to Assets</Link>
        </Button>
      </Empty>
    );
  }

  const utilization = calculateUtilization(
    asset.usageHours,
    asset.maxUsageHours
  );
  const currentValue =
    asset.purchasePrice === undefined
      ? undefined
      : calculateDepreciation(
          asset.purchasePrice,
          asset.purchaseDate,
          asset.depreciationRate
        );
  const maintenanceDue = isMaintenanceDue(asset);

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <PageHeader
        title={asset.name}
        description={asset.assetId}
        actions={
          canEdit || canDelete ? (
            <>
              {canEdit && (
                <Button asChild variant="outline">
                  <Link href={routes.resources.assets.detail(asset.id).edit}>
                    <Edit className="mr-2 h-4 w-4" />
                    Edit
                  </Link>
                </Button>
              )}
              {canDelete && (
                <Button
                  variant="outline"
                  className="text-red-600 hover:text-red-700"
                  onClick={() => setConfirmingDelete(true)}
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete
                </Button>
              )}
            </>
          ) : undefined
        }
      />

      <ConfirmDialog
        open={confirmingDelete}
        onOpenChange={setConfirmingDelete}
        title="Delete asset?"
        description={`${asset.name} will be permanently deleted. This cannot be undone.`}
        confirmLabel="Delete"
        onConfirm={() => void handleDelete()}
        pending={deleteAsset.isPending}
      />

      {/* Status Badges & Alerts */}
      <div className="flex flex-wrap gap-2">
        <Badge className={getAssetStatusBadgeColor(asset.status)}>
          {assetStatusLabels[asset.status]}
        </Badge>
        <Badge className={getAssetConditionBadgeColor(asset.condition)}>
          {assetConditionLabels[asset.condition]}
        </Badge>
        <Badge variant="outline">{assetTypeLabels[asset.type]}</Badge>
        {maintenanceDue && (
          <Badge
            variant="outline"
            className="border-orange-500 text-orange-600 dark:text-orange-400"
          >
            <AlertCircle className="mr-1 h-3 w-3" />
            Maintenance Due in {daysUntilMaintenance}d
          </Badge>
        )}
      </div>

      {/* Actions stay in view, above the folded record */}
      {((canTransfer && !asset.inTransitSiteTransferId) ||
        canReadDocuments) && (
        <div className="flex flex-wrap gap-2">
          {canTransfer && !asset.inTransitSiteTransferId && (
            <Button asChild variant="outline">
              <Link
                href={`${routes.resources.transfers.new}?assetId=${asset.id}`}
              >
                <TrendingUp className="mr-2 h-4 w-4" />
                Transfer to another site
              </Link>
            </Button>
          )}
          {canReadDocuments && (
            <Button variant="outline" onClick={() => setShowingDocuments(true)}>
              <FileText className="mr-2 h-4 w-4" />
              View Documents
            </Button>
          )}
        </div>
      )}

      {canReadDocuments && (
        <AssetDocumentsDialog
          assetId={asset.id}
          assetName={asset.name}
          open={showingDocuments}
          onOpenChange={setShowingDocuments}
        />
      )}

      <AssetInTransitNotice asset={asset} />

      <DetailSummary
        title="Asset details"
        data-testid="asset-details"
        facts={[
          { label: 'Location', value: asset.location.name },
          { label: 'Assigned to', value: asset.assignedTo },
          { label: 'Project', value: asset.assignedProject },
          { label: 'Category', value: asset.category },
        ]}
      >
        <DetailFieldGrid>
          <DetailField
            label="Description"
            className="sm:col-span-2 lg:col-span-3"
          >
            {asset.description || 'No description provided'}
          </DetailField>
          <DetailField label="Current Location" icon={MapPin}>
            {asset.location.name}
            <div className="text-sm font-normal text-zinc-600 dark:text-zinc-400">
              {asset.location.address}
            </div>
          </DetailField>
          {asset.assignedTo && (
            <DetailField label="Assigned To" icon={User}>
              {asset.assignedToId ? (
                <Link
                  href={employeeFilterHref(
                    routes.resources.assets.href,
                    asset.assignedToId,
                    'assignee'
                  )}
                  className="hover:underline"
                >
                  {asset.assignedTo}
                </Link>
              ) : (
                asset.assignedTo
              )}
            </DetailField>
          )}
          {asset.assignedProject && (
            <DetailField label="Assigned Project" icon={Building2}>
              {asset.assignedProject}
            </DetailField>
          )}
          <DetailField label="Category">{asset.category}</DetailField>
          <DetailField label="Age" icon={Calendar}>
            {Math.floor(
              (now - asset.purchaseDate.getTime()) / (1000 * 60 * 60 * 24 * 365)
            )}{' '}
            years
          </DetailField>
          <DetailField label="Manufacturer" icon={Truck}>
            {asset.manufacturer || 'N/A'}
          </DetailField>
          <DetailField label="Model" icon={Cog}>
            {asset.model || 'N/A'}
          </DetailField>
          <DetailField label="Serial Number" icon={FileText}>
            {asset.serialNumber || 'N/A'}
          </DetailField>
          {asset.registrationNumber && (
            <DetailField label="Registration No." icon={Shield}>
              {asset.registrationNumber}
            </DetailField>
          )}
          {asset.warrantyExpiry && (
            <DetailField label="Warranty" icon={Shield}>
              Valid until {format(asset.warrantyExpiry, 'MMM d, yyyy')}
            </DetailField>
          )}
          {asset.fuelType && (
            <DetailField label="Fuel Type" icon={Fuel}>
              {asset.fuelType}
            </DetailField>
          )}
          {asset.maintenanceSchedule && (
            <DetailField label="Maintenance Schedule" icon={Wrench}>
              {asset.maintenanceSchedule}
            </DetailField>
          )}
          {asset.lastMaintenanceDate && (
            <DetailField label="Last Maintenance" icon={CheckCircle2}>
              {format(asset.lastMaintenanceDate, 'MMM d, yyyy')}
            </DetailField>
          )}
          {asset.insuranceProvider && (
            <>
              <DetailField label="Insurance Provider" icon={Shield}>
                {asset.insuranceProvider}
              </DetailField>
              {asset.policyNumber && (
                <DetailField label="Policy Number" icon={FileText}>
                  {asset.policyNumber}
                </DetailField>
              )}
              {asset.insuranceExpiry && (
                <DetailField label="Insurance Expiry" icon={Calendar}>
                  {format(asset.insuranceExpiry, 'MMM d, yyyy')}
                </DetailField>
              )}
            </>
          )}
          {asset.specifications && (
            <DetailField
              label="Specifications"
              className="sm:col-span-2 lg:col-span-3"
            >
              {Object.entries(asset.specifications).map(([key, value]) => (
                <div key={key} className="text-sm">
                  <span className="text-muted-foreground">{key}:</span>{' '}
                  {value as string}
                </div>
              ))}
            </DetailField>
          )}
          {asset.notes && (
            <DetailField label="Notes" className="sm:col-span-2 lg:col-span-3">
              <span className="whitespace-pre-wrap">{asset.notes}</span>
            </DetailField>
          )}
        </DetailFieldGrid>
      </DetailSummary>

      <StatTileGrid>
        <StatTile
          label="Current Value"
          icon={TrendingDown}
          value={
            currentValue === undefined ? '—' : formatRupeesShort(currentValue)
          }
          hint={`${asset.depreciationRate}% annual depreciation`}
        />
        <StatTile
          label="Purchase Price"
          icon={DollarSign}
          value={
            asset.purchasePrice === undefined
              ? '—'
              : formatRupeesShort(asset.purchasePrice)
          }
          hint={format(asset.purchaseDate, 'MMM d, yyyy')}
        />
        {asset.usageHours !== undefined && asset.maxUsageHours ? (
          <StatTile
            label="Utilization"
            icon={Clock}
            tone={getUtilizationTone(utilization)}
            value={`${utilization.toFixed(1)}%`}
            hint={`${asset.usageHours} / ${asset.maxUsageHours} hrs`}
          />
        ) : null}
        {asset.nextMaintenanceDate && (
          <StatTile
            label="Next Maintenance"
            icon={Calendar}
            tone={maintenanceDue ? 'amber' : 'neutral'}
            value={format(asset.nextMaintenanceDate, 'MMM d, yyyy')}
            hint={maintenanceDue ? 'Due Soon!' : undefined}
          />
        )}
      </StatTileGrid>

      <AssetMovementHistory assetId={asset.id} />
    </div>
  );
}
