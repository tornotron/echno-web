'use client';

import Link from 'next/link';
import { routes } from '@/nav';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/shadcn/card';
import { Button } from '@/components/shadcn/button';
import { StatTile, StatTileGrid } from '@/components/shared/stat-tiles';
import {
  Edit,
  Package,
  ShoppingCart,
  AlertTriangle,
  WarehouseIcon,
  BarChart3,
  MapPin,
} from 'lucide-react';
import { useMaterialStock } from '@tornotron/echno-core/inventory-transactions/hooks';
import type { Material } from '@tornotron/echno-core/materials/types';
import { Can } from '@/components/common/can';
import {
  MATERIALS_EDIT_ACCESS,
  MATERIAL_CONSUMPTION_CREATE_ACCESS,
  PURCHASE_ORDERS_CREATE_ACCESS,
} from '@/nav/access/roles';

interface MaterialOverviewTabProps {
  material: Material;
}

export function MaterialOverviewTab({ material }: MaterialOverviewTabProps) {
  const { data: materialStock } = useMaterialStock(material.id);

  const currentStock = material.currentStock;
  const isLowStock =
    currentStock !== undefined &&
    material.reorderLevel !== undefined &&
    currentStock <= material.reorderLevel;

  return (
    <div className="space-y-4 sm:space-y-6">
      <StatTileGrid>
        <StatTile
          label="Current Stock"
          icon={WarehouseIcon}
          tone={isLowStock ? 'red' : 'neutral'}
          value={currentStock === undefined ? '—' : currentStock}
          hint={material.unit}
        />
        <StatTile
          label="Reorder Level"
          icon={AlertTriangle}
          tone={isLowStock ? 'red' : 'neutral'}
          value={
            material.reorderLevel === undefined ? '—' : material.reorderLevel
          }
          hint="trigger reorder below this"
        />
        <StatTile
          label="Stock Value"
          icon={BarChart3}
          value={
            material.stockValue === undefined
              ? '—'
              : `₹${material.stockValue.toLocaleString('en-IN')}`
          }
          hint="total stock value"
        />
        <StatTile
          label="Locations"
          icon={MapPin}
          value={materialStock?.locationStock.length ?? '—'}
        />
      </StatTileGrid>

      <div className="flex flex-wrap gap-2">
        <Can config={MATERIALS_EDIT_ACCESS}>
          <Button variant="outline" asChild>
            <Link href={routes.resources.materials.detail(material.id).edit}>
              <Edit className="mr-2 h-4 w-4" />
              Edit Material
            </Link>
          </Button>
        </Can>
        <Can config={MATERIAL_CONSUMPTION_CREATE_ACCESS}>
          <Button variant="outline" asChild>
            <Link href={routes.resources.materialConsumptions.new}>
              <ShoppingCart className="mr-2 h-4 w-4" />
              Record Consumption
            </Link>
          </Button>
        </Can>
        <Can config={PURCHASE_ORDERS_CREATE_ACCESS}>
          <Button variant="outline" asChild>
            <Link href={routes.resources.purchaseOrders.new}>
              <Package className="mr-2 h-4 w-4" />
              Create Purchase Order
            </Link>
          </Button>
        </Can>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5" />
            Stock Thresholds
          </CardTitle>
          <CardDescription>
            Stock control levels for this material
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
            <div>
              <div className="text-sm text-zinc-500">Min Stock</div>
              <div className="font-semibold">
                {material.minStock === undefined
                  ? '—'
                  : `${material.minStock} ${material.unit}`}
              </div>
            </div>
            <div>
              <div className="text-sm text-zinc-500">Max Stock</div>
              <div className="font-semibold">
                {material.maxStock === undefined
                  ? '—'
                  : `${material.maxStock} ${material.unit}`}
              </div>
            </div>
            <div>
              <div className="text-sm text-zinc-500">Safety Stock</div>
              <div className="font-semibold">
                {material.safetyStock === undefined
                  ? '—'
                  : `${material.safetyStock} ${material.unit}`}
              </div>
            </div>
            <div>
              <div className="text-sm text-zinc-500">MOQ</div>
              <div className="font-semibold">
                {material.moq === undefined
                  ? '—'
                  : `${material.moq} ${material.unit}`}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
