/**
 * config/nav.config.ts
 *
 * Backward-compatibility shim.
 *
 * All logic has moved to the nav/ platform.
 * This file re-exports everything that existing consumers expect
 * so they continue to work without any changes.
 *
 * Migrate imports to '@/nav' when convenient:
 *   Before: import { navigation } from '@/config/nav.config'
 *   After:  import { navigation } from '@/nav'
 */

export type { NavItem } from '@/nav/types';

export { DASHBOARD_BASE, navigation, publicRoutes } from '@/nav';
