'use client';

import { useEffect, useRef } from 'react';
import { useAuthSession } from '@/lib/auth/client';
import { useQueryClient } from '@tanstack/react-query';

/**
 * Resets the query cache whenever the session's organization changes.
 *
 * Query keys are not organization-scoped: the tenant travels to the backend in an
 * {@code X-Organization-Id} header the proxy stamps from the session token, not in
 * the cache key. The session adopts a different organization whenever the person's
 * default changes (`useSessionOrganizationSync`), and when it does every cached entry
 * is reset, so no query serves the previous tenant's rows before it refetches under
 * the new organization.
 *
 * Reset, not `clear()`: clearing removes the queries from the cache while the mounted
 * hooks stay attached to them, so a page already on screen kept the answers it had and
 * never asked again. That is what left a new administrator on "Access Denied" after the
 * first sign-in, when the session took its organization while the page was drawn. A
 * reset empties each query in place and refetches the ones in use.
 */
export function OrgCacheGuard({ children }: { children: React.ReactNode }) {
  const { data: session } = useAuthSession();
  const queryClient = useQueryClient();
  const orgId = session?.user?.defaultOrganizationId;
  const previousOrgId = useRef<string | number | null | undefined>(undefined);

  useEffect(() => {
    if (orgId === undefined) return; // organization not established yet

    if (previousOrgId.current === undefined) {
      // First organization seen this mount: record it without clearing.
      previousOrgId.current = orgId;
      return;
    }

    if (previousOrgId.current !== orgId) {
      previousOrgId.current = orgId;
      void queryClient.resetQueries();
    }
  }, [orgId, queryClient]);

  return <>{children}</>;
}
