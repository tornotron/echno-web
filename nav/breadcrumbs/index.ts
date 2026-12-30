/**
 * nav/breadcrumbs/index.ts
 *
 * Turns an address into breadcrumb facts. Label, visibility and whether the
 * crumb is a link all come from the route the address matches, never from the
 * folder name alone: several folders share one (`projects` is both the main
 * list and a step under Billing).
 */

import type { ComposedNavItem } from '../types';
import { flattenComposedNav } from '../indexes';

/** Segments never shown in breadcrumbs. */
export const BASE_HIDDEN_SEGMENTS: ReadonlySet<string> = new Set([
  'users',
  'dashboard',
]);

/** Words for segments that name an action or sit outside the nav tree. */
const SEGMENT_LABELS: Record<string, string> = {
  new: 'New',
  edit: 'Edit',
};

export interface Crumb {
  label: string;
  hidden: boolean;
  /** Shown as text: the address has no page, or is a section header. */
  isNonInteractive: boolean;
}

/**
 * Create a breadcrumb utilities bundle from a composed nav tree.
 * Call once and memoize the result.
 */
export function createBreadcrumbUtils(nav: ComposedNavItem[]) {
  const routes = flattenComposedNav(nav).map((item) => ({
    item,
    pattern: item.path.split('/').filter(Boolean),
  }));

  /** The route an address opens; a static folder wins over `[param]`. */
  function matchRoute(path: string): ComposedNavItem | undefined {
    const segments = path.split('/').filter(Boolean);
    // '0' for a static folder and '1' for a dynamic one, so the lowest key is
    // the match Next.js would pick.
    let best: { item: ComposedNavItem; key: string } | undefined;
    for (const { item, pattern } of routes) {
      if (pattern.length !== segments.length) continue;
      const matches = pattern.every(
        (part, i) => part.startsWith('[') || part === segments[i]
      );
      if (!matches) continue;
      const key = pattern.map((p) => (p.startsWith('[') ? '1' : '0')).join('');
      if (!best || key < best.key) best = { item, key };
    }
    return best?.item;
  }

  /** The crumb for the last segment of `path`. */
  function resolveCrumb(path: string): Crumb {
    const segment = path.split('/').findLast(Boolean) ?? '';
    const route = matchRoute(path);
    // A dynamic route's label names the kind of record, not this record.
    const named = route && !route.isDynamic ? route : undefined;

    return {
      label:
        named?.breadcrumb ??
        SEGMENT_LABELS[segment] ??
        named?.label ??
        segment.charAt(0).toUpperCase() + segment.slice(1).replaceAll('-', ' '),
      hidden:
        BASE_HIDDEN_SEGMENTS.has(segment) || (route?.breadcrumbHidden ?? false),
      isNonInteractive: route ? !route.hasPage || route.nonInteractive : false,
    };
  }

  return { matchRoute, resolveCrumb };
}

export type BreadcrumbUtils = ReturnType<typeof createBreadcrumbUtils>;
