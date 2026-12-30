/**
 * lib/utils/navigation-utils.ts
 *
 * Navigation utility functions.
 * Re-exports from the nav/ platform so existing consumers continue to work.
 *
 * Consumers may migrate to '@/nav' directly when convenient.
 */

import { flattenComposedNav } from '@/nav/indexes';
import { navigation } from '@/nav';
import type { NavItem } from '@/nav/types';

// ---------------------------------------------------------------------------
// Flatten
// ---------------------------------------------------------------------------

/** Recursively flatten a NavItem[] tree into a single-level array. */
export function flattenNavItems(items: NavItem[]): NavItem[] {
  return flattenComposedNav(items);
}

/** Pre-computed flat list of every NavItem in the nav tree. */
const allNavItems = flattenComposedNav(navigation);

// ---------------------------------------------------------------------------
// Lookup helpers
// ---------------------------------------------------------------------------

/** Find the first NavItem whose path matches exactly. */
export function findNavItemByPath(path: string): NavItem | undefined {
  return allNavItems.find((item) => item.path === path);
}

/** Find the first NavItem whose segment matches. */
export function findNavItemBySegment(segment: string): NavItem | undefined {
  return allNavItems.find((item) => item.segment === segment);
}

// ---------------------------------------------------------------------------
// Sidebar helpers
// ---------------------------------------------------------------------------

/** Return only the top-level navigation items that should appear in the sidebar. */
export function getSidebarItems(): NavItem[] {
  return filterSidebarItems(navigation);
}

function filterSidebarItems(items: NavItem[]): NavItem[] {
  return items
    .filter((item) => !item.sidebarHidden && !item.isDynamic)
    .map((item) => ({
      ...item,
      children: item.children ? filterSidebarItems(item.children) : [],
    }));
}

// ---------------------------------------------------------------------------
// Active-state helpers
// ---------------------------------------------------------------------------

/** Returns true when currentPath matches itemUrl or is a sub-route. */
export function isPathActive(itemUrl: string, currentPath: string): boolean {
  if (currentPath === itemUrl) return true;
  return currentPath.startsWith(itemUrl + '/');
}

// ---------------------------------------------------------------------------
// ID detection
// ---------------------------------------------------------------------------

/** Returns true if the segment looks like a numeric or UUID identifier. */
export function isIdSegment(segment: string): boolean {
  return (
    /^\d+$/.test(segment) ||
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      segment
    )
  );
}

// ---------------------------------------------------------------------------
// Re-exports for convenience
// ---------------------------------------------------------------------------

export type { NavItem } from '@/nav/types';
export { navigation, DASHBOARD_BASE } from '@/nav';
