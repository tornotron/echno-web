'use client';

import {
  AuthSessionProvider,
  signOut,
  useAuthSession,
  type AuthSession,
} from '@/lib/auth/client';
import { QueryProvider } from './query-provider';
import { OrgCacheGuard } from './org-cache-guard';
import { UserPrefetcher } from './user-prefetcher';
import { useOrganizationPrefetch } from '@/features/organization/hooks/use-organization-prefetch';
import { useModulesPrefetch } from '@/hooks/use-modules-prefetch';
import { useSessionOrganizationSync } from '@/hooks/use-session-organization-sync';
import { useCallback, useEffect, useMemo } from 'react';
import type { AuthProviderName } from '@/lib/auth/provider';
import { apiClient } from '@/lib/api/api-client';
import { toast } from '@/lib/styles/toast-styles';
import { clearAllFormDrafts } from '@/lib/forms/form-draft-storage';
import { endSessionForLifecycle } from '@/lib/auth/sign-in-flow';
import {
  useSessionLifecycle,
  type SessionNotifier,
} from '@/hooks/use-session-lifecycle';

/**
 * Wires the session lifecycle to the things it needs from the outside world.
 *
 * All the reasoning lives in `useSessionLifecycle`; this holds the session and
 * the two collaborators the hook takes as arguments rather than imports.
 */
function SessionMonitor({ children }: { children: React.ReactNode }) {
  const { data: session, status, update } = useAuthSession();

  const notify = useMemo<SessionNotifier>(
    () => ({
      error: (message, options) => toast.error(message, options),
      warning: (message, options) => toast.warning(message, options),
      dismiss: (id) => toast.dismiss(id),
    }),
    []
  );

  // Every sign-out this hook performs is one the user did not ask for: idle,
  // revoked, or a session that simply stopped working. Form drafts are swept on
  // the way out because they hold employee names, wages and vendor terms, and a
  // site machine is usually a shared one. The deliberate sign-out is swept in
  // `lib/auth/auth-utils.ts`, which is the path the menu takes.
  //
  // The sign-out is registered so a Login click waits for it, and on `/` it
  // ends the session without navigating (see `lib/auth/sign-in-flow.ts`).
  const signOutClearingDrafts = useCallback(
    (options: { callbackUrl: string }) => {
      clearAllFormDrafts();
      return endSessionForLifecycle(
        signOut,
        globalThis.location?.pathname ?? '',
        options
      );
    },
    []
  );

  useSessionLifecycle({
    session,
    status,
    update,
    signOut: signOutClearingDrafts,
    notify,
  });

  // Sync organization ID header with every session change
  useEffect(() => {
    if (status === 'authenticated' && session?.user?.defaultOrganizationId) {
      apiClient.setDefaultHeader(
        'X-Organization-Id',
        String(session.user.defaultOrganizationId)
      );
    }
  }, [status, session?.user?.defaultOrganizationId]);

  return <>{children}</>;
}

/**
 * Runs feature-level prefetch hooks that must execute inside
 * QueryProvider + SessionProvider context.
 */
function FeaturePrefetcher({ children }: { children: React.ReactNode }) {
  useSessionOrganizationSync();
  useOrganizationPrefetch();
  useModulesPrefetch();
  return <>{children}</>;
}

export function Providers({
  children,
  authProvider,
  initialSession,
}: {
  children: React.ReactNode;
  /** The sign-in provider, read on the server by the root layout. */
  authProvider?: AuthProviderName;
  /**
   * The session the page was rendered with, or null when nobody is signed in. Undefined leaves the
   * browser to ask for it. See `getInitialSession` in `lib/auth/server.ts`.
   */
  initialSession?: AuthSession | null;
}) {
  return (
    // NextAuth refetches the session whenever a tab becomes visible, which
    // reaches the `jwt()` callback and can exchange the refresh token. That
    // path is invisible to the coordinator every other refresh goes through,
    // and it raced one, which is what revoked a user's session mid-form.
    // `useSessionLifecycle` owns the visibility handling instead, so the
    // refreshes all queue behind each other.
    <AuthSessionProvider
      provider={authProvider}
      session={initialSession}
      refetchOnWindowFocus={false}
    >
      <SessionMonitor>
        <QueryProvider>
          <OrgCacheGuard>
            <UserPrefetcher>
              <FeaturePrefetcher>{children}</FeaturePrefetcher>
            </UserPrefetcher>
          </OrgCacheGuard>
        </QueryProvider>
      </SessionMonitor>
    </AuthSessionProvider>
  );
}
