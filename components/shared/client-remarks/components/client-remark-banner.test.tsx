import { afterAll, afterEach, describe, expect, mock, test } from 'bun:test';
import { createElement } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render } from '@testing-library/react';
import * as realUseCan from '@/hooks/use-can';
import {
  ClientRemarkItemType,
  ClientRemarkStatus,
  type ClientRemark,
} from '@tornotron/echno-core/client-remarks/types';

/**
 * The open-remark banner and the hold on an item's actions. Pinned: the
 * banner lists each open remark; Resolve is offered to the person it went to
 * or someone who may change the item, and needs a note; held actions are
 * greyed out with the reason and cannot be clicked.
 */

let canResolve = true;
const savedUseCan = { ...realUseCan };
afterAll(() => {
  mock.module('@/hooks/use-can', () => savedUseCan);
});
mock.module('@/hooks/use-can', () => ({
  useCan: () => ({ allowed: canResolve, isLoading: false }),
}));

const { ClientRemarkBanner } = await import('./client-remark-banner');
const { HeldActions } = await import('./held-actions');

function remark(overrides: Partial<ClientRemark> = {}): ClientRemark {
  return {
    id: '5f0c2b1e-8d3a-4c7b-9e1f-2a3b4c5d6e7f',
    itemType: ClientRemarkItemType.task,
    itemId: '42',
    itemLabel: 'Pour the slab',
    body: 'The slab looks low on grid C.',
    status: ClientRemarkStatus.open,
    authorName: 'Asha',
    routedToName: 'Ravi',
    routedToMe: false,
    createdAt: '2026-12-30T10:00:00',
    ...overrides,
  };
}

function renderBanner(open: ClientRemark[], canEditItem: boolean) {
  return render(
    createElement(
      QueryClientProvider,
      { client: new QueryClient() },
      createElement(ClientRemarkBanner, {
        itemType: ClientRemarkItemType.task,
        open,
        canEditItem,
      })
    )
  );
}

afterEach(() => {
  cleanup();
  canResolve = true;
});

describe('ClientRemarkBanner', () => {
  test('renders nothing when no remark is open', () => {
    const { container } = renderBanner([], true);
    expect(container.innerHTML).toBe('');
  });

  test('lists the open remark with who left it and where it went', () => {
    const { getByTestId } = renderBanner([remark()], false);
    const banner = getByTestId('client-remark-banner');
    expect(banner.textContent).toContain('Open client remark');
    expect(banner.textContent).toContain('The slab looks low on grid C.');
    expect(banner.textContent).toContain('Asha');
    expect(banner.textContent).toContain('Sent to Ravi');
  });

  test('offers Resolve to the person it went to and to someone who may change the item', () => {
    expect(
      renderBanner([remark({ routedToMe: true })], false).queryByText('Resolve')
    ).not.toBeNull();
    cleanup();
    expect(
      renderBanner([remark()], true).queryByText('Resolve')
    ).not.toBeNull();
    cleanup();
    expect(renderBanner([remark()], false).queryByText('Resolve')).toBeNull();
    cleanup();
    canResolve = false;
    expect(
      renderBanner([remark({ routedToMe: true })], true).queryByText('Resolve')
    ).toBeNull();
  });

  test('the resolve dialog will not send without a note', () => {
    const view = renderBanner([remark({ routedToMe: true })], false);
    fireEvent.click(view.getByText('Resolve'));
    const send = document.querySelectorAll('button');
    const resolveButton = [...send].find(
      (b) => b.textContent === 'Resolve' && b.closest('[role="dialog"]')
    );
    expect(resolveButton?.hasAttribute('disabled')).toBe(true);
    const note = document.querySelector(
      '[aria-label="Resolution note"]'
    ) as HTMLTextAreaElement;
    fireEvent.change(note, { target: { value: 'Relevelled the formwork' } });
    expect(resolveButton?.hasAttribute('disabled')).toBe(false);
  });
});

describe('HeldActions', () => {
  test('renders the actions untouched when nothing is held', () => {
    let clicked = false;
    const view = render(
      createElement(
        HeldActions,
        { message: null },
        createElement('button', { onClick: () => (clicked = true) }, 'Edit')
      )
    );
    fireEvent.click(view.getByText('Edit'));
    expect(clicked).toBe(true);
    expect(view.queryByTestId('held-actions')).toBeNull();
  });

  test('greys the actions out with the reason while a remark is open', () => {
    const view = render(
      createElement(
        HeldActions,
        { message: 'This task has an open client remark from Asha.' },
        createElement('button', null, 'Edit')
      )
    );
    const held = view.getByTestId('held-actions');
    expect(held.getAttribute('aria-disabled')).toBe('true');
    expect(held.getAttribute('aria-label')).toContain('open client remark');
    expect(held.querySelector('[inert]')).not.toBeNull();
  });
});
