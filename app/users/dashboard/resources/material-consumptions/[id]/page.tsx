'use client';

import { use } from 'react';
import Link from 'next/link';
import { routes } from '@/nav';
import { employeeFilterHref } from '@/hooks/use-employee-filter';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/shadcn/card';
import {
  Empty,
  EmptyMedia,
  EmptyHeader,
  EmptyTitle,
  EmptyDescription,
} from '@/components/shadcn/empty';
import { Button } from '@/components/shadcn/button';
import { PageHeader } from '@/components/common';
import { Badge } from '@/components/shadcn/badge';
import {
  Loader2,
  FlameKindling,
  Package,
  CalendarDays,
  User,
  FolderOpen,
  MapPin,
  ClipboardList,
} from 'lucide-react';
import { format } from 'date-fns';
import {
  ConsumptionType,
  consumptionTypeLabels,
} from '@tornotron/echno-core/materials/types';
import { useMaterialConsumption } from '@tornotron/echno-core/material-consumption/hooks';
import {
  DetailField,
  DetailFieldGrid,
  DetailSummary,
} from '@/components/shared/detail-summary';
import { StatTile, StatTileGrid } from '@/components/shared/stat-tiles';
import { AccessGate } from '@/components/common/access-gate';
import { MATERIAL_CONSUMPTION_READ_ACCESS } from '@/nav/access/roles';

const consumptionTypeBadgeColors: Record<ConsumptionType, string> = {
  [ConsumptionType.usedFromStock]:
    'bg-blue-100 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400',
  [ConsumptionType.transferred]:
    'bg-purple-100 text-purple-700 dark:bg-purple-900/20 dark:text-purple-400',
};

function MaterialConsumptionDetailPageContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: rawId } = use(params);
  const id = Number(rawId);

  const { data: consumption, isLoading } = useMaterialConsumption(id);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <Loader2 className="mx-auto mb-4 h-12 w-12 animate-spin text-zinc-400" />
          <p className="text-zinc-600 dark:text-zinc-400">
            Loading consumption...
          </p>
        </div>
      </div>
    );
  }

  if (!consumption) {
    return (
      <Empty variant="default">
        <EmptyMedia variant="icon">
          <FlameKindling className="size-6" />
        </EmptyMedia>
        <EmptyHeader>
          <EmptyTitle>Consumption record not found</EmptyTitle>
          <EmptyDescription>
            This record may have been deleted or the link is invalid.
          </EmptyDescription>
        </EmptyHeader>
        <Button asChild variant="outline">
          <Link href={routes.resources.materialConsumptions.href}>
            Back to Consumptions
          </Link>
        </Button>
      </Empty>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <PageHeader
        title={consumption.materialName}
        description={
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              className={
                consumptionTypeBadgeColors[consumption.consumptionType]
              }
            >
              {consumptionTypeLabels[consumption.consumptionType]}
            </Badge>
            <span className="text-muted-foreground text-sm">
              Recorded{' '}
              {format(new Date(consumption.consumptionDate), 'MMM dd, yyyy')}
            </span>
          </div>
        }
      />

      <DetailSummary
        title="Consumption details"
        data-testid="consumption-details"
        facts={[
          { label: 'Recorded by', value: consumption.createdBy?.name },
          { label: 'Project', value: consumption.projectName },
          { label: 'Location', value: consumption.storageLocationName },
          { label: 'Task', value: consumption.taskTitle },
        ]}
      >
        <DetailFieldGrid>
          <DetailField label="Material" icon={Package}>
            {consumption.materialName}
          </DetailField>
          <DetailField label="Type" icon={FlameKindling}>
            {consumptionTypeLabels[consumption.consumptionType]}
          </DetailField>
          <DetailField label="Date" icon={CalendarDays}>
            {format(new Date(consumption.consumptionDate), 'MMM dd, yyyy')}
          </DetailField>
          <DetailField label="Recorded By" icon={User}>
            {consumption.createdBy?.id ? (
              <Link
                href={employeeFilterHref(
                  routes.resources.materialConsumptions.href,
                  consumption.createdBy.id,
                  'creator'
                )}
                className="hover:underline"
              >
                {consumption.createdBy.name}
              </Link>
            ) : (
              consumption.createdBy?.name
            )}
          </DetailField>
          {consumption.projectName && (
            <DetailField label="Project" icon={FolderOpen}>
              {consumption.projectName}
            </DetailField>
          )}
          {consumption.storageLocationName && (
            <DetailField label="Storage Location" icon={MapPin}>
              {consumption.storageLocationName}
            </DetailField>
          )}
          {consumption.taskTitle && (
            <DetailField label="Task" icon={ClipboardList}>
              {consumption.taskTitle}
            </DetailField>
          )}
        </DetailFieldGrid>
      </DetailSummary>

      <StatTileGrid>
        <StatTile
          label="Quantity"
          icon={Package}
          value={consumption.quantity}
          hint="units consumed"
        />
      </StatTileGrid>

      {consumption.details && (
        <Card>
          <CardHeader>
            <CardTitle>Details</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm whitespace-pre-wrap">{consumption.details}</p>
          </CardContent>
        </Card>
      )}

      <div>
        <Button variant="outline" asChild>
          <Link href={routes.resources.materialConsumptions.href}>
            ← Back to Consumptions
          </Link>
        </Button>
      </div>
    </div>
  );
}

export default function MaterialConsumptionDetailPage(
  props: React.ComponentProps<typeof MaterialConsumptionDetailPageContent>
) {
  return (
    <AccessGate
      config={MATERIAL_CONSUMPTION_READ_ACCESS}
      subject="view material consumption"
      allowed="roles your organization has given this permission"
      backHref={routes.resources.href}
      backLabel="Back to Resources"
    >
      <MaterialConsumptionDetailPageContent {...props} />
    </AccessGate>
  );
}
