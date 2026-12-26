import { describe, expect, test } from 'bun:test';
import { resourcesMetadata } from './resources.meta';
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
 * Pins which permission each Resources entry carries, so a later edit cannot
 * silently drop one and put a 403-on-click link back in the sidebar
 * (echno-web #427). Every store document is its own area on the access
 * matrix: the list and detail carry its `read`, the hidden form routes its
 * `create` or `edit`.
 */
const GATED: Record<string, AccessConfig> = {
  'resources-goods-receipts': GOODS_RECEIPTS_READ_ACCESS,
  'resources-goods-receipts-new': GOODS_RECEIPTS_CREATE_ACCESS,
  'resources-goods-receipts-[id]': GOODS_RECEIPTS_READ_ACCESS,
  'resources-indents': INDENTS_READ_ACCESS,
  'resources-indents-new': INDENTS_CREATE_ACCESS,
  'resources-indents-[id]': INDENTS_READ_ACCESS,
  'resources-material-consumptions': MATERIAL_CONSUMPTION_READ_ACCESS,
  'resources-material-consumptions-new': MATERIAL_CONSUMPTION_CREATE_ACCESS,
  'resources-material-consumptions-[id]': MATERIAL_CONSUMPTION_READ_ACCESS,
  'resources-materials': MATERIALS_READ_ACCESS,
  'resources-materials-all-materials': MATERIALS_READ_ACCESS,
  'resources-materials-new': MATERIALS_CREATE_ACCESS,
  'resources-materials-[id]': MATERIALS_READ_ACCESS,
  'resources-materials-[id]-edit': MATERIALS_EDIT_ACCESS,
  'resources-purchase-orders': PURCHASE_ORDERS_READ_ACCESS,
  'resources-purchase-orders-new': PURCHASE_ORDERS_CREATE_ACCESS,
  'resources-purchase-orders-[id]': PURCHASE_ORDERS_READ_ACCESS,
  'resources-stock-adjustments': STOCK_ADJUSTMENT_READ_ACCESS,
  'resources-stock-adjustments-new': STOCK_ADJUSTMENT_CREATE_ACCESS,
  'resources-stock-adjustments-[id]': STOCK_ADJUSTMENT_READ_ACCESS,
  'resources-stock-adjustments-[id]-edit': STOCK_ADJUSTMENT_EDIT_ACCESS,
  'resources-storage-locations': STORAGE_LOCATION_READ_ACCESS,
  'resources-storage-locations-new': STORAGE_LOCATION_CREATE_ACCESS,
  'resources-storage-locations-[id]': STORAGE_LOCATION_READ_ACCESS,
  'resources-storage-locations-[id]-edit': STORAGE_LOCATION_EDIT_ACCESS,
  'resources-transfers': SITE_TRANSFER_READ_ACCESS,
  'resources-transfers-new': SITE_TRANSFER_CREATE_ACCESS,
  'resources-transfers-[id]': SITE_TRANSFER_READ_ACCESS,
  'resources-transfers-[id]-edit': SITE_TRANSFER_EDIT_ACCESS,
  'resources-assets-new': ASSET_CREATE_ACCESS,
  'resources-assets-[id]-edit': ASSET_EDIT_ACCESS,
};

describe('resourcesMetadata gates', () => {
  test('every store entry, including hidden children, carries its own permission and hides when locked', () => {
    for (const [id, access] of Object.entries(GATED)) {
      const meta = resourcesMetadata[id as keyof typeof resourcesMetadata];
      expect(meta, id).toBeDefined();
      expect(meta.access, id).toBe(access);
      expect(meta.hideWhenLocked, id).toBe(true);
    }
  });

  test('the section root, the asset register and reversals stay open', () => {
    const open = Object.entries(resourcesMetadata).filter(
      ([id]) => !(id in GATED)
    );
    expect(open.map(([id]) => id).toSorted()).toEqual([
      'resources',
      'resources-assets',
      'resources-assets-[id]',
      'resources-reversals',
      'resources-reversals-[id]',
    ]);
    for (const [id, meta] of open) {
      expect((meta as { access?: unknown }).access, id).toBeUndefined();
    }
  });
});
