'use client';

import { useEffect } from 'react';
import { useAuthSession } from '@/lib/auth/client';
import { useQueryClient } from '@tanstack/react-query';
import { userService } from '@tornotron/echno-core/user/services';
import { userKeys } from '@tornotron/echno-core/user/hooks/keys';
import { logger } from '@/lib/logger';

/** Matches the hooks' own stale time, so a prefetch never repeats a read they would reuse. */
const PREFETCH_STALE_MS = 60 * 1000;

/**
 * UserPrefetcher
 *
 * Starts the person's profile and employee records loading as soon as the session is known, both
 * at once, so the pages and the navigation that read them through `useUser` and
 * `useUserEmployees` find them already on the way.
 *
 * It goes through the query cache under the same keys those hooks use, so a hook that mounts
 * while a prefetch is in flight joins it instead of asking again. The previous version called the
 * services directly and wrote the results in afterwards, which meant each of these was fetched
 * twice on every page load, the records only after the profile had arrived, and the page drawn
 * again for each answer.
 *
 * Organization prefetching is handled separately by `useOrganizationPrefetch` in
 * `features/organization/hooks/use-organization-prefetch.ts`.
 */
export function UserPrefetcher({ children }: { children: React.ReactNode }) {
  const { status } = useAuthSession();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (status !== 'authenticated') return;

    // prefetchQuery never throws, and does nothing while the cached entry is still fresh.
    void queryClient
      .prefetchQuery({
        queryKey: userKeys.all,
        queryFn: () => userService.getCurrentUser(),
        staleTime: PREFETCH_STALE_MS,
      })
      .then(() => logger.debug('User profile prefetched'));
    void queryClient
      .prefetchQuery({
        queryKey: userKeys.employees(),
        queryFn: () => userService.getUserEmployees(),
        staleTime: PREFETCH_STALE_MS,
      })
      .then(() => logger.debug('User employee records prefetched'));
  }, [status, queryClient]);

  return <>{children}</>;
}
