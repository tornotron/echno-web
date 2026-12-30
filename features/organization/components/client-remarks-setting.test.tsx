import { afterAll, afterEach, describe, expect, mock, test } from 'bun:test';
import { createElement } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import * as realHooks from '@tornotron/echno-core/client-remarks/hooks';
import * as realUseCan from '@/hooks/use-can';

/**
 * The org admin's switch for the hold an open client remark puts on its item.
 * Pinned: on by default, an admin can turn it off, anyone else sees it read-only.
 */

let isAdmin = true;
let stored: { organizationId: number; blockChanges?: boolean } = {
  organizationId: 7,
};
const saves: Array<{ id: number; data: { blockChanges: boolean } }> = [];

// Snapshotted before the mocks below, and put back after this file so the
// stubs do not leak into other test files sharing the process.
const savedUseCan = { ...realUseCan };
const savedHooks = { ...realHooks };
afterAll(() => {
  mock.module('@/hooks/use-can', () => savedUseCan);
  mock.module('@tornotron/echno-core/client-remarks/hooks', () => savedHooks);
});
mock.module('@/hooks/use-can', () => ({
  useCan: () => ({ allowed: isAdmin, isLoading: false }),
}));
mock.module('@tornotron/echno-core/client-remarks/hooks', () => ({
  ...realHooks,
  useClientRemarksSetting: () => ({
    data: { blockChanges: true, ...stored },
    isPending: false,
    isSuccess: true,
    isError: false,
  }),
  useSetClientRemarksSetting: () => ({
    isPending: false,
    mutateAsync: (args: { id: number; data: { blockChanges: boolean } }) => {
      saves.push(args);
      return Promise.resolve({ organizationId: args.id, ...args.data });
    },
  }),
}));
mock.module('@/lib/styles/toast-styles', () => ({
  toast: { success: () => {}, error: () => {} },
}));

const { ClientRemarksSetting } = await import('./client-remarks-setting');

function renderSetting() {
  return render(
    createElement(
      QueryClientProvider,
      { client: new QueryClient() },
      createElement(ClientRemarksSetting, { organizationId: 7 })
    )
  );
}

const toggle = () =>
  document.querySelector(
    '[aria-label="Hold items with an open client remark"]'
  ) as HTMLButtonElement;

afterEach(() => {
  cleanup();
  isAdmin = true;
  stored = { organizationId: 7 };
  saves.length = 0;
});

describe('ClientRemarksSetting', () => {
  test('is on by default and an admin can turn it off', async () => {
    renderSetting();
    expect(toggle().getAttribute('aria-checked')).toBe('true');
    await act(async () => {
      fireEvent.click(toggle());
    });
    expect(saves).toEqual([{ id: 7, data: { blockChanges: false } }]);
  });

  test('is read-only for anyone else', () => {
    isAdmin = false;
    stored = { organizationId: 7, blockChanges: false };
    renderSetting();
    expect(toggle().getAttribute('aria-checked')).toBe('false');
    expect(toggle().hasAttribute('disabled')).toBe(true);
  });
});
