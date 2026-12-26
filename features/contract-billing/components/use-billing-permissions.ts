'use client';

import { useCurrentUserAccess } from '@tornotron/echno-core/access/hooks';
import { billingPermissions, type BillingPermissions } from '../lib/access';

/**
 * The signed-in user's {@link BillingPermissions} on one project, from
 * `GET /access/web/current-user-access`. Every billing button reads these
 * rather than role names, so a role an organization made itself, or one given
 * on a single project, shows exactly what the server allows.
 */
export function useBillingPermissions(
  projectId?: number | null
): BillingPermissions {
  const { access } = useCurrentUserAccess();
  return billingPermissions(access, projectId);
}
