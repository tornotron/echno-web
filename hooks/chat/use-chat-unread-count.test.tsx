import { beforeEach, describe, expect, mock, test } from 'bun:test';
import { createElement, type ReactNode } from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

/**
 * The sidebar badge is drawn by the shell on every page. It has to total the rooms' unread
 * counts, follow the invalidation the chat stream sends, and read neither the employee nor
 * the project directory on the way.
 */

const mustNotBeCalled = () => {
  throw new Error('the unread badge must not read a directory');
};

mock.module('@tornotron/echno-core/employee/hooks', () => ({
  useEmployees: mustNotBeCalled,
  useEmployeeLookup: mustNotBeCalled,
}));

mock.module('@tornotron/echno-core/user/hooks', () => ({
  useUserEmployees: mustNotBeCalled,
}));

mock.module('@tornotron/echno-core/project/hooks', () => ({
  useProjects: mustNotBeCalled,
  useProject: mustNotBeCalled,
}));

let rooms = [{ unreadCount: 3 }, { unreadCount: 0 }, { unreadCount: 4 }];
const getRooms = mock(async (_organizationId?: number) => rooms);

mock.module('@/services/chat-service', () => ({
  chatService: { getRooms, getRoomById: async () => null },
}));

const { useChatUnreadCount } = await import('./use-chat-rooms');

let queryClient: QueryClient;

function wrapper({ children }: { children: ReactNode }) {
  return createElement(QueryClientProvider, { client: queryClient }, children);
}

beforeEach(() => {
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  rooms = [{ unreadCount: 3 }, { unreadCount: 0 }, { unreadCount: 4 }];
  getRooms.mockClear();
});

describe('useChatUnreadCount', () => {
  test('totals the unread counts of every room', async () => {
    const { result } = renderHook(() => useChatUnreadCount(1), { wrapper });

    await waitFor(() => expect(result.current).toBe(7));
  });

  test('follows the invalidation the chat stream sends', async () => {
    const { result } = renderHook(() => useChatUnreadCount(1), { wrapper });
    await waitFor(() => expect(result.current).toBe(7));

    rooms = [{ unreadCount: 1 }];
    await act(() =>
      queryClient.invalidateQueries({ queryKey: ['chat-rooms'] })
    );

    await waitFor(() => expect(result.current).toBe(1));
  });

  test('asks for nothing until the organization is known', () => {
    const { result } = renderHook(() => useChatUnreadCount(), { wrapper });

    expect(result.current).toBe(0);
    expect(getRooms).not.toHaveBeenCalled();
  });
});
