'use client';

import { ClipboardList, PackageCheck, PackageMinus, Plus } from 'lucide-react';
import { PageHeader } from '@/components/common';
import { routes } from '@/nav';
import { useMaterials } from '@tornotron/echno-core/materials/hooks';
import { useAllMaterialConsumptions } from '@tornotron/echno-core/material-consumption/hooks';
import {
  MaterialsKpiStrip,
  MaterialsDashboardTable,
  StockValueByMaterial,
  LowStockAlert,
  TopProjectsConsuming,
  RecentStockMovements,
} from '@/features/materials/components';
import { AccessGate } from '@/components/common/access-gate';
import {
  GOODS_RECEIPTS_CREATE_ACCESS,
  INDENTS_CREATE_ACCESS,
  MATERIAL_CONSUMPTION_CREATE_ACCESS,
  MATERIALS_READ_ACCESS,
  MATERIALS_CREATE_ACCESS,
} from '@/nav/access/roles';
import { useCan } from '@/hooks/use-can';
import { ActionRibbon } from '@/components/shared/action-ribbon';
import { PageSkeleton } from '@/components/common/page-skeleton';
import { ErrorState } from '@/components/common';
import { Card } from '@/components/shadcn/card';

function MaterialsPageContent() {
  const { data: materials = [], isLoading, isError, refetch } = useMaterials();
  const { data: consumptions = [] } = useAllMaterialConsumptions();
  // Each action carries the gate of the "New" button on its own list page.
  const { allowed: canAddMaterial } = useCan(MATERIALS_CREATE_ACCESS);
  const { allowed: canRaiseIndent } = useCan(INDENTS_CREATE_ACCESS);
  const { allowed: canReceiveGoods } = useCan(GOODS_RECEIPTS_CREATE_ACCESS);
  const { allowed: canRecordConsumption } = useCan(
    MATERIAL_CONSUMPTION_CREATE_ACCESS
  );

  if (isLoading) {
    return <PageSkeleton variant="list" />;
  }

  if (isError) {
    return (
      <Card className="py-0">
        <ErrorState
          title="Materials could not be loaded"
          onRetry={() => void refetch()}
        />
      </Card>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title="Materials"
        description="Manage and track all materials in your inventory"
      />

      <ActionRibbon
        label="Materials actions"
        actions={[
          {
            label: 'Add Material',
            icon: Plus,
            href: routes.resources.materials.new,
            hidden: !canAddMaterial,
          },
          {
            label: 'Raise Indent',
            icon: ClipboardList,
            href: routes.resources.indents.new,
            hidden: !canRaiseIndent,
          },
          {
            label: 'Record Goods Receipt',
            icon: PackageCheck,
            href: routes.resources.goodsReceipts.new,
            hidden: !canReceiveGoods,
          },
          {
            label: 'Record Consumption',
            icon: PackageMinus,
            href: routes.resources.materialConsumptions.new,
            hidden: !canRecordConsumption,
          },
        ]}
      />

      <MaterialsKpiStrip materials={materials} consumptions={consumptions} />

      <div className="flex flex-col gap-4 sm:gap-6 lg:flex-row lg:items-start">
        {/* Main column */}
        <div className="min-w-0 flex-1 space-y-4 sm:space-y-6">
          <MaterialsDashboardTable materials={materials} />
          <RecentStockMovements consumptions={consumptions} />
        </div>

        {/* Right sidebar */}
        <div className="w-full shrink-0 space-y-4 lg:w-72 xl:w-80">
          <StockValueByMaterial materials={materials} />
          <LowStockAlert />
          <TopProjectsConsuming consumptions={consumptions} />
        </div>
      </div>
    </div>
  );
}

export default function MaterialsPage() {
  return (
    <AccessGate
      config={MATERIALS_READ_ACCESS}
      subject="view materials"
      allowed="roles your organization has given this permission"
      backHref={routes.href}
      backLabel="Back to Home"
    >
      <MaterialsPageContent />
    </AccessGate>
  );
}
