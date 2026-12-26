'use client';

import Link from 'next/link';
import { Loader2, Plus } from 'lucide-react';
import { PageHeader } from '@/components/common';
import { Button } from '@/components/shadcn/button';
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
  MATERIALS_READ_ACCESS,
  MATERIALS_CREATE_ACCESS,
} from '@/nav/access/roles';
import { Can } from '@/components/common/can';

function MaterialsPageContent() {
  const { data: materials = [], isLoading, isError } = useMaterials();
  const { data: consumptions = [] } = useAllMaterialConsumptions();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-zinc-400" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex items-center justify-center py-12">
        <p className="text-sm text-zinc-500">
          Failed to load materials. Please refresh the page.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title="Materials"
        description="Manage and track all materials in your inventory"
        actions={
          <Can config={MATERIALS_CREATE_ACCESS}>
            <Button asChild>
              <Link href={routes.resources.materials.new}>
                <Plus className="mr-2 h-4 w-4" />
                Add Material
              </Link>
            </Button>
          </Can>
        }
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
      backHref={routes.resources.href}
      backLabel="Back to Resources"
    >
      <MaterialsPageContent />
    </AccessGate>
  );
}
