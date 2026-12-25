/**
 * The sign-in email card on the profile. Pinned: with nothing open the person
 * gets the request form, which refuses their current address; an open request
 * replaces the form, and only a pending one offers cancel; the request goes
 * out trimmed. Every module replaced here is put back when the file ends.
 */
import {
  afterAll,
  afterEach,
  beforeEach,
  describe,
  expect,
  mock,
  test,
} from 'bun:test';
import { createElement } from 'react';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import * as realHooks from '@tornotron/echno-core/email-change-requests/hooks';
import * as realToastStyles from '@/lib/styles/toast-styles';
import type { EmailChangeRequest } from '@tornotron/echno-core/email-change-requests/types';

const originals = { hooks: { ...realHooks }, toast: { ...realToastStyles } };

let mine: EmailChangeRequest[] = [];
const asked: string[] = [];
const cancelled: string[] = [];

mock.module('@tornotron/echno-core/email-change-requests/hooks', () => ({
  ...originals.hooks,
  useMyEmailChangeRequests: () => ({ data: mine, isLoading: false }),
  useRequestEmailChange: () => ({
    isPending: false,
    mutate: (email: string) => asked.push(email),
  }),
  useCancelEmailChange: () => ({
    isPending: false,
    mutate: (id: string) => cancelled.push(id),
  }),
}));
mock.module('@/lib/styles/toast-styles', () => ({
  toast: { success: () => {}, error: () => {} },
}));

const { EmailChangeCard } = await import('./email-change-card');

afterAll(() => {
  mock.module(
    '@tornotron/echno-core/email-change-requests/hooks',
    () => originals.hooks
  );
  mock.module('@/lib/styles/toast-styles', () => originals.toast);
});

const request = (extra: Partial<EmailChangeRequest>): EmailChangeRequest => ({
  id: 'req-1',
  userId: 1,
  newEmail: 'asha@new.test',
  status: 'PENDING',
  ...extra,
});

const byTestId = (id: string) =>
  document.querySelector(`[data-testid="${id}"]`);

function renderCard() {
  render(createElement(EmailChangeCard, { currentEmail: 'asha@old.test' }));
}

beforeEach(() => {
  mine = [];
  asked.length = 0;
  cancelled.length = 0;
});
afterEach(cleanup);

describe('EmailChangeCard', () => {
  test('with nothing open, the form sends the trimmed address', async () => {
    renderCard();
    const input = byTestId('email-change-input') as HTMLInputElement;
    await act(async () => {
      fireEvent.change(input, { target: { value: '  asha@new.test ' } });
    });
    await act(async () => {
      fireEvent.submit(byTestId('email-change-form') as HTMLFormElement);
    });
    expect(asked).toEqual(['asha@new.test']);
  });

  test('the current address is not offered as a change', async () => {
    renderCard();
    await act(async () => {
      fireEvent.change(byTestId('email-change-input') as HTMLInputElement, {
        target: { value: 'ASHA@old.test' },
      });
    });
    expect(
      (byTestId('email-change-submit') as HTMLButtonElement).disabled
    ).toBe(true);
    await act(async () => {
      fireEvent.submit(byTestId('email-change-form') as HTMLFormElement);
    });
    expect(asked).toEqual([]);
  });

  test('a pending request replaces the form and can be cancelled', async () => {
    mine = [request({})];
    renderCard();
    expect(byTestId('email-change-form')).toBeNull();
    expect(byTestId('email-change-current')?.textContent).toContain(
      'asha@new.test'
    );
    await act(async () => {
      fireEvent.click(byTestId('email-change-cancel') as HTMLElement);
    });
    expect(cancelled).toEqual(['req-1']);
  });

  test('an approved request offers no cancel and no form', () => {
    mine = [request({ status: 'APPROVED' })];
    renderCard();
    expect(byTestId('email-change-form')).toBeNull();
    expect(byTestId('email-change-cancel')).toBeNull();
  });

  test('a rejection shows its reason above a fresh form', () => {
    mine = [
      request({ status: 'REJECTED', rejectionReason: 'Use the work address' }),
    ];
    renderCard();
    expect(byTestId('email-change-current')?.textContent).toContain(
      'Use the work address'
    );
    expect(byTestId('email-change-form')).not.toBeNull();
  });
});
