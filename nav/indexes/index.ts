/**
 * nav/indexes/index.ts
 *
 * Runtime index builders over the composed navigation tree.
 * These provide O(1) lookups for labels, icons, access config, etc.
 * Built once at module initialization time and memoized.
 */

import type { ComposedNavItem } from '../types';

// ---------------------------------------------------------------------------
// Tree flattener
// ---------------------------------------------------------------------------

export function flattenComposedNav(
  items: ComposedNavItem[]
): ComposedNavItem[] {
  const result: ComposedNavItem[] = [];
  for (const item of items) {
    result.push(item);
    if (item.children.length > 0)
      result.push(...flattenComposedNav(item.children));
  }
  return result;
}

// ---------------------------------------------------------------------------
// Index builders
// ---------------------------------------------------------------------------

/** Build an O(1) map from route ID to ComposedNavItem. */
export function buildIdIndex(
  items: ComposedNavItem[]
): Readonly<Record<string, ComposedNavItem>> {
  return Object.fromEntries(
    flattenComposedNav(items).map((item) => [item.id, item])
  );
}

/** Build an O(1) map from path to ComposedNavItem. */
export function buildPathIndex(
  items: ComposedNavItem[]
): Readonly<Record<string, ComposedNavItem>> {
  return Object.fromEntries(
    flattenComposedNav(items).map((item) => [item.path, item])
  );
}

/**
 * Build a parent-child map keyed by parent ID.
 * Useful for programmatic traversal without walking the tree.
 */
export function buildParentIndex(
  items: ComposedNavItem[]
): Readonly<Record<string, ComposedNavItem[]>> {
  const map: Record<string, ComposedNavItem[]> = {};

  function walk(nodes: ComposedNavItem[]): void {
    for (const node of nodes) {
      map[node.id] = node.children;
      if (node.children.length > 0) walk(node.children);
    }
  }

  walk(items);
  return map;
}
