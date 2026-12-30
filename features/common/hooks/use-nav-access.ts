'use client';

import { useMemo } from 'react';
import { useEmployeeRoles } from '@tornotron/echno-core/employee/hooks';
import { useCurrentUserAccess } from '@tornotron/echno-core/access/hooks';
import { useUser } from '@tornotron/echno-core/user/hooks';
import {
  isAdmin as hasAdminRole,
  isManagerOrAbove as hasManagerRole,
} from '@tornotron/echno-core/employee/types';
import { getPermissionsForRole, type AccessContext, type Role } from '@/nav';
import {
  useEnabledModuleIds,
  shouldShowNavSkeleton,
} from '@/hooks/use-enabled-module-ids';
import { isNavAccessPending } from '@/lib/rbac/nav-readiness';

/**
 * Collapse the backend's ~48 `OrgRole` values into the coarse tier that
 * `nav/access` evaluates (`admin | manager | employee`).
 *
 * The nav AccessConfig constants (ADMIN_ONLY, MANAGER_AND_ABOVE) are written
 * in terms of tiers, while `Employee.orgRoles` carries job-family roles like
 * SYSTEM_ADMIN or SITE_MANAGER. Without this mapping the two vocabularies
 * never intersect and every gated item reads as locked.
 */
function toNavRole(orgRoles: string[]): Role {
  if (hasAdminRole(orgRoles)) return 'admin';
  if (hasManagerRole(orgRoles)) return 'manager';
  return 'employee';
}

/**
 * What the sidebar and the command palette judge a nav entry against, so the
 * two offer the same pages to the same reader.
 */
export function useNavAccess() {
  const { orgRoles, employee, isLoading: rolesLoading } = useEmployeeRoles();
  const { isLoading: profileLoading } = useUser();
  const { moduleIds: enabledModules, isLoading: modulesLoading } =
    useEnabledModuleIds();
  const { access, isLoading: accessLoading } = useCurrentUserAccess();

  // Pending until the modules, the role and the access are all known, so no
  // entry is drawn locked and then unlocked a moment later.
  const pending =
    shouldShowNavSkeleton({
      isLoading: modulesLoading,
      moduleIds: enabledModules,
    }) ||
    isNavAccessPending({
      profileLoading,
      rolesLoading,
      hasEmployee: employee !== undefined,
      accessLoading,
    });

  const context = useMemo<AccessContext>(() => {
    const role = toNavRole(orgRoles as string[]);
    return {
      role,
      // Passed alongside the collapsed tier so entries gated on a specific
      // backend role (allowOrgRoles, e.g. the store documents) can resolve.
      orgRoles,
      // The caller's access on the matrix, for entries gated on one of its
      // permissions (matrixPermission, e.g. the asset forms).
      access,
      permissions: getPermissionsForRole(role),
      isAuthenticated: true,
      enabledModules,
    };
  }, [orgRoles, access, enabledModules]);

  return { context, pending, orgRoles, employee };
}
