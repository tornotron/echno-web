import { describe, expect, test } from 'bun:test';
import { allNavItems, getSidebarItems } from '@/nav';
import type { ComposedNavItem } from '@/nav';
import { STOCK_ADJUSTMENT_READ_ACCESS } from '@/nav/access/roles';

/**
 * Stock adjustments carried `sidebarHidden: true` from the first metadata
 * commit, so the whole module (list, detail, approve, reject, edit) was
 * reachable only by typing the URL. These tests pin it visible.
 *
 * Its reads are `inventory:read` on the access matrix, so the entry is gated
 * on that permission and hidden when locked like the goods receipts, and a
 * labourer is not offered a link that 403s.
 */

function findById(
  items: readonly ComposedNavItem[],
  id: string
): ComposedNavItem | undefined {
  for (const item of items) {
    if (item.id === id) return item;
    const nested = findById(item.children, id);
    if (nested) return nested;
  }
  return undefined;
}

describe('Resources sidebar entries', () => {
  test('stock adjustments is reachable from the sidebar', () => {
    const found = findById(getSidebarItems(), 'resources-stock-adjustments');
    expect(found === undefined).toBe(false);
    expect(found?.label).toBe('Stock Adjustments');
  });

  test('it sits under the Resources group, not at the top level', () => {
    const resources = getSidebarItems().find((item) => item.id === 'resources');
    expect(resources === undefined).toBe(false);
    const child = resources?.children.find(
      (item) => item.id === 'resources-stock-adjustments'
    );
    expect(child === undefined).toBe(false);
  });

  test('it is shown on the same terms as the goods receipts', () => {
    const receipts = allNavItems.find(
      (i) => i.id === 'resources-goods-receipts'
    );
    const adjustments = allNavItems.find(
      (i) => i.id === 'resources-stock-adjustments'
    );
    expect(receipts === undefined).toBe(false);
    expect(adjustments === undefined).toBe(false);
    expect(adjustments?.sidebarHidden).toBe(receipts?.sidebarHidden ?? true);
    expect(adjustments?.access).toBe(STOCK_ADJUSTMENT_READ_ACCESS);
    expect(receipts?.hideWhenLocked).toBe(true);
    expect(adjustments?.hideWhenLocked).toBe(true);
  });

  test('its own child pages stay out of the sidebar', () => {
    const sidebar = getSidebarItems();
    for (const id of [
      'resources-stock-adjustments-new',
      'resources-stock-adjustments-[id]',
      'resources-stock-adjustments-[id]-edit',
    ]) {
      expect(findById(sidebar, id) === undefined).toBe(true);
    }
  });
});
