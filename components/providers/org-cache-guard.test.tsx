import { afterEach, describe, expect, mock, test } from 'bun:test';
import { act, cleanup, render, waitFor } from '@testing-library/react';
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from '@tanstack/react-query';
import * as realAuthClient from '@/lib/auth/client';

// bun's mock.module replaces the module for the whole run, so the stand-in hands every other test
// the real hook and answers with the session below only while this file has set one.
const originals = { ...realAuthClient };
let session: { user: { defaultOrganizationId: string } } | null = null;

mock.module('@/lib/auth/client', () => ({
  ...originals,
  useAuthSession: () =>
    session
      ? { data: session, status: 'authenticated', update: async () => session }
      : originals.useAuthSession(),
}));

const { OrgCacheGuard } = await import('./org-cache-guard');

afterEach(() => {
  cleanup();
  session = null;
});

describe('OrgCacheGuard', () => {
  // The first page after an invited administrator signs in: drawn while the session has no
  // organization yet, then the session takes one.
  test('a page already on screen reads again under the organization the session takes', async () => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false, staleTime: 60_000 } },
    });
    let answer = 'read before the organization';
    let shown: string | undefined;
    function Page() {
      shown = useQuery({
        queryKey: ['access'],
        queryFn: async () => answer,
      }).data;
      return null;
    }
    const tree = () => (
      <QueryClientProvider client={client}>
        <OrgCacheGuard>
          <Page />
        </OrgCacheGuard>
      </QueryClientProvider>
    );

    session = { user: { defaultOrganizationId: '' } };
    const { rerender } = render(tree());
    await waitFor(() => expect(shown).toBe('read before the organization'));

    answer = 'read under organization 7';
    session = { user: { defaultOrganizationId: '7' } };
    await act(async () => {
      rerender(tree());
    });

    await waitFor(() => expect(shown).toBe('read under organization 7'));
  });

  test('the previous organization’s answers are dropped when the session moves', async () => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false, staleTime: 60_000 } },
    });
    client.setQueryData(['projects'], ['organization 3 project']);
    const tree = () => (
      <QueryClientProvider client={client}>
        <OrgCacheGuard>{null}</OrgCacheGuard>
      </QueryClientProvider>
    );

    session = { user: { defaultOrganizationId: '3' } };
    const { rerender } = render(tree());
    session = { user: { defaultOrganizationId: '7' } };
    await act(async () => {
      rerender(tree());
    });

    expect(client.getQueryData(['projects'])).toBeUndefined();
  });
});
