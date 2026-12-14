'use client';

import { useEffect, useRef } from 'react';
import { useUser } from '@tornotron/echno-core/user/hooks';
import { useAuthSession } from '@/lib/auth/client';
import {
  ORGANIZATION_SYNC,
  organizationSyncAttempt,
} from '@/lib/auth/session-organization';
import { sessionRefresh } from '@/lib/auth/session-refresh-lock';
import { logger } from '@/lib/logger';

/**
 * Keeps the session's organization in line with the person's default organization.
 *
 * The BFF sends the session's organization with every backend call, and the session reads it only
 * when the person signs in. The person's profile (`GET /user/web`) is where the default actually
 * lives, and it changes when they press "Set as Default", when the app picks one for someone who
 * had none, and when they create or join an organization. Whenever the profile and the session
 * disagree, this asks the server to read the organization again (`ORGANIZATION_SYNC`). The new
 * organization then reaches the session, `OrgCacheGuard` drops the previous organization's cached
 * data, and every query reloads under the new one, with no sign-out.
 *
 * When to ask is decided by `organizationSyncAttempt`. The server takes the organization from the
 * backend, never from here, so an attempt that runs early changes nothing.
 *
 * It goes through the same lock as every other session refresh, because under Keycloak `update()`
 * can also exchange the refresh token, and two exchanges racing is what revokes a session.
 */
export function useSessionOrganizationSync(): void {
  const { data: session, status, update } = useAuthSession();
  const authenticated = status === 'authenticated';
  const { data: user, dataUpdatedAt } = useUser({ enabled: authenticated });
  const lastTried = useRef<string | null>(null);

  const sessionOrganization = String(
    session?.user?.defaultOrganizationId ?? ''
  );
  let profileOrganization: string | undefined;
  if (user) {
    profileOrganization =
      user.defaultOrganizationId == null
        ? ''
        : String(user.defaultOrganizationId);
  }

  useEffect(() => {
    const attempt = organizationSyncAttempt({
      authenticated,
      sessionOrganization,
      profileOrganization,
      profileReadAt: dataUpdatedAt,
      lastAttempt: lastTried.current,
    });
    if (attempt === null) return;
    lastTried.current = attempt;
    sessionRefresh
      .refreshExclusive(() => update(ORGANIZATION_SYNC))
      .catch((error: unknown) => {
        logger.warn('Could not bring the session organization up to date', {
          reason: error instanceof Error ? error.message : 'unknown',
        });
      });
  }, [
    authenticated,
    profileOrganization,
    sessionOrganization,
    dataUpdatedAt,
    update,
  ]);
}
