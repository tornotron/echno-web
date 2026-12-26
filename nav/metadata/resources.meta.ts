import {
  Boxes,
  PackageCheck,
  MapPin,
  ClipboardList,
  ShoppingCart,
  ArrowLeftRight,
  TrendingDown,
  Warehouse,
  Undo2,
} from 'lucide-react';
import type { MetadataRegistry, RouteMetadata } from '../types';
import {
  ASSET_CREATE_ACCESS,
  ASSET_EDIT_ACCESS,
  GOODS_RECEIPTS_CREATE_ACCESS,
  GOODS_RECEIPTS_READ_ACCESS,
  INDENTS_CREATE_ACCESS,
  INDENTS_READ_ACCESS,
  MATERIAL_CONSUMPTION_CREATE_ACCESS,
  MATERIAL_CONSUMPTION_READ_ACCESS,
  MATERIALS_CREATE_ACCESS,
  MATERIALS_EDIT_ACCESS,
  MATERIALS_READ_ACCESS,
  PURCHASE_ORDERS_CREATE_ACCESS,
  PURCHASE_ORDERS_READ_ACCESS,
  SITE_TRANSFER_CREATE_ACCESS,
  SITE_TRANSFER_EDIT_ACCESS,
  SITE_TRANSFER_READ_ACCESS,
  STOCK_ADJUSTMENT_CREATE_ACCESS,
  STOCK_ADJUSTMENT_EDIT_ACCESS,
  STOCK_ADJUSTMENT_READ_ACCESS,
  STORAGE_LOCATION_CREATE_ACCESS,
  STORAGE_LOCATION_EDIT_ACCESS,
  STORAGE_LOCATION_READ_ACCESS,
  type AccessConfig,
} from '../access/roles';

/**
 * Each store document is its own area on the access matrix, read and written
 * under its own permissions, so every entry carries the permission its page
 * calls: the list and detail the area's `read`, the hidden form routes its
 * `create` or `edit`. Hidden rather than shown locked: there is nothing to
 * upsell to a labourer who cannot book a GRN. Applied to the hidden children
 * too, so any consumer that filters the full tree (not only the sidebar) sees
 * the same answer.
 */
const gate = (access: AccessConfig) =>
  ({ access, hideWhenLocked: true }) satisfies RouteMetadata;

/**
 * Registering and changing an asset need `assets:create` and `assets:edit` on
 * the access matrix (echno-backend #914). The register itself stays open to
 * any member.
 */
const assetCreate = {
  access: ASSET_CREATE_ACCESS,
  hideWhenLocked: true,
} satisfies RouteMetadata;

const assetEdit = {
  access: ASSET_EDIT_ACCESS,
  hideWhenLocked: true,
} satisfies RouteMetadata;

export const resourcesMetadata = {
  resources: {
    label: 'Resources',
    icon: Boxes,
    nonInteractive: true,
    section: 'operations',
    order: 6,
  },

  'resources-assets': {
    label: 'Assets',
    icon: PackageCheck,
    order: 2,
  },
  'resources-assets-new': {
    ...assetCreate,
    label: 'New Asset',
    sidebarHidden: true,
  },
  'resources-assets-[id]': { label: 'Asset', sidebarHidden: true },
  'resources-assets-[id]-edit': {
    ...assetEdit,
    label: 'Edit',
    sidebarHidden: true,
  },

  'resources-goods-receipts': {
    ...gate(GOODS_RECEIPTS_READ_ACCESS),
    label: 'GRN',
    icon: PackageCheck,
    order: 6,
  },
  'resources-goods-receipts-new': {
    ...gate(GOODS_RECEIPTS_CREATE_ACCESS),
    label: 'New GRN',
    sidebarHidden: true,
  },
  'resources-goods-receipts-[id]': {
    ...gate(GOODS_RECEIPTS_READ_ACCESS),
    label: 'GRN',
    sidebarHidden: true,
  },

  'resources-indents': {
    ...gate(INDENTS_READ_ACCESS),
    label: 'Indents',
    icon: ClipboardList,
    order: 4,
  },
  'resources-indents-new': {
    ...gate(INDENTS_CREATE_ACCESS),
    label: 'New Indent',
    sidebarHidden: true,
  },
  'resources-indents-[id]': {
    ...gate(INDENTS_READ_ACCESS),
    label: 'Indent',
    sidebarHidden: true,
  },

  'resources-material-consumptions': {
    ...gate(MATERIAL_CONSUMPTION_READ_ACCESS),
    label: 'Material Consumptions',
    icon: TrendingDown,
    order: 8,
  },
  'resources-material-consumptions-new': {
    ...gate(MATERIAL_CONSUMPTION_CREATE_ACCESS),
    label: 'New Consumption',
    sidebarHidden: true,
  },
  'resources-material-consumptions-[id]': {
    ...gate(MATERIAL_CONSUMPTION_READ_ACCESS),
    label: 'Consumption',
    sidebarHidden: true,
  },

  'resources-materials': {
    ...gate(MATERIALS_READ_ACCESS),
    label: 'Materials',
    icon: Warehouse,
    order: 1,
  },
  'resources-materials-all-materials': {
    ...gate(MATERIALS_READ_ACCESS),
    label: 'All Materials',
    sidebarHidden: true,
  },
  'resources-materials-new': {
    ...gate(MATERIALS_CREATE_ACCESS),
    label: 'New Material',
    sidebarHidden: true,
  },
  'resources-materials-[id]': {
    ...gate(MATERIALS_READ_ACCESS),
    label: 'Material',
    sidebarHidden: true,
  },
  'resources-materials-[id]-edit': {
    ...gate(MATERIALS_EDIT_ACCESS),
    label: 'Edit',
    sidebarHidden: true,
  },

  'resources-purchase-orders': {
    ...gate(PURCHASE_ORDERS_READ_ACCESS),
    label: 'Purchase Orders',
    icon: ShoppingCart,
    order: 5,
  },
  'resources-purchase-orders-new': {
    ...gate(PURCHASE_ORDERS_CREATE_ACCESS),
    label: 'New Purchase Order',
    sidebarHidden: true,
  },
  'resources-purchase-orders-[id]': {
    ...gate(PURCHASE_ORDERS_READ_ACCESS),
    label: 'Purchase Order',
    sidebarHidden: true,
  },

  // Stock adjustments sit in the `inventory` area. Approving and deleting are
  // narrower and are gated on the detail page.
  'resources-stock-adjustments': {
    ...gate(STOCK_ADJUSTMENT_READ_ACCESS),
    label: 'Stock Adjustments',
    icon: ArrowLeftRight,
    order: 9,
  },
  'resources-stock-adjustments-new': {
    ...gate(STOCK_ADJUSTMENT_CREATE_ACCESS),
    label: 'New Adjustment',
    sidebarHidden: true,
  },
  'resources-stock-adjustments-[id]': {
    ...gate(STOCK_ADJUSTMENT_READ_ACCESS),
    label: 'Adjustment',
    sidebarHidden: true,
  },
  'resources-stock-adjustments-[id]-edit': {
    ...gate(STOCK_ADJUSTMENT_EDIT_ACCESS),
    label: 'Edit',
    sidebarHidden: true,
  },

  // Reversal requests on transfers, orders and receipts. Same terms as stock
  // adjustments: any member reads and may ask on their own document; the
  // decision endpoints are guarded server-side.
  'resources-reversals': {
    label: 'Reversals',
    icon: Undo2,
    order: 10,
  },
  'resources-reversals-[id]': {
    label: 'Reversal',
    sidebarHidden: true,
  },

  'resources-storage-locations': {
    ...gate(STORAGE_LOCATION_READ_ACCESS),
    label: 'Storage Locations',
    icon: MapPin,
    order: 3,
  },
  'resources-storage-locations-new': {
    ...gate(STORAGE_LOCATION_CREATE_ACCESS),
    label: 'New Location',
    sidebarHidden: true,
  },
  'resources-storage-locations-[id]': {
    ...gate(STORAGE_LOCATION_READ_ACCESS),
    label: 'Storage Location',
    sidebarHidden: true,
  },
  'resources-storage-locations-[id]-edit': {
    ...gate(STORAGE_LOCATION_EDIT_ACCESS),
    label: 'Edit',
    sidebarHidden: true,
  },

  'resources-transfers': {
    ...gate(SITE_TRANSFER_READ_ACCESS),
    label: 'Site Transfers',
    icon: ArrowLeftRight,
    order: 7,
  },
  'resources-transfers-new': {
    ...gate(SITE_TRANSFER_CREATE_ACCESS),
    label: 'New Transfer',
    sidebarHidden: true,
  },
  'resources-transfers-[id]': {
    ...gate(SITE_TRANSFER_READ_ACCESS),
    label: 'Transfer',
    sidebarHidden: true,
  },
  'resources-transfers-[id]-edit': {
    ...gate(SITE_TRANSFER_EDIT_ACCESS),
    label: 'Edit',
    sidebarHidden: true,
  },
} satisfies MetadataRegistry;
