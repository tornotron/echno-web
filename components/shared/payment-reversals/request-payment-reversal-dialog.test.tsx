/**
 * The request dialog asks for a reason before anything is sent, caps it at
 * the length the server accepts, and stays open while the request is in
 * flight so a refusal can be read beside the reason typed.
 *
 * Assertions are on counts and booleans, never on a rendered Radix node.
 */
import { afterEach, describe, expect, mock, test } from 'bun:test';
import { act, cleanup, fireEvent, render } from '@testing-library/react';

import { RequestPaymentReversalDialog } from './request-payment-reversal-dialog';

const onOpenChange = mock((..._args: unknown[]) => {});
const onRequest = mock((..._args: unknown[]) => {});

afterEach(() => {
  cleanup();
  onOpenChange.mockClear();
  onRequest.mockClear();
});

function renderDialog(isPending: boolean) {
  render(
    <RequestPaymentReversalDialog
      open
      onOpenChange={onOpenChange}
      paymentLabel="construction payment PMT-2026-0031"
      onRequest={onRequest}
      isPending={isPending}
    />
  );
}

function reasonBox(): HTMLTextAreaElement | null {
  return document.body.querySelector('#payment-reversal-reason');
}

function submitButton(): HTMLButtonElement | undefined {
  return [...document.body.querySelectorAll('button')].find((b) =>
    b.textContent?.includes('Request reversal')
  ) as HTMLButtonElement | undefined;
}

describe('requesting a payment reversal', () => {
  test('the request cannot be sent without a reason', () => {
    renderDialog(false);
    expect(submitButton()?.disabled).toBe(true);

    act(() => {
      fireEvent.change(reasonBox()!, { target: { value: '   ' } });
    });
    expect(submitButton()?.disabled).toBe(true);

    act(() => {
      fireEvent.change(reasonBox()!, {
        target: { value: '  Cheque returned unpaid  ' },
      });
    });
    expect(submitButton()?.disabled).toBe(false);

    act(() => {
      fireEvent.click(submitButton()!);
    });
    expect(onRequest.mock.calls.length).toBe(1);
    expect(onRequest.mock.calls[0]?.[0]).toBe('Cheque returned unpaid');
  });

  test('the reason is capped at the 400 characters the server accepts', () => {
    renderDialog(false);
    expect(reasonBox()?.maxLength).toBe(400);
  });

  test('the dialog names the payment', () => {
    renderDialog(false);
    expect(
      document.body.textContent?.includes('construction payment PMT-2026-0031')
    ).toBe(true);
  });

  test('escape closes it while nothing is in flight', () => {
    renderDialog(false);
    act(() => {
      fireEvent.keyDown(document.body, { key: 'Escape' });
    });
    expect(onOpenChange.mock.calls.length).toBe(1);
    expect(onOpenChange.mock.calls[0]?.[0]).toBe(false);
  });

  test('escape is ignored while the request is in flight', () => {
    renderDialog(true);
    act(() => {
      fireEvent.keyDown(document.body, { key: 'Escape' });
    });
    expect(onOpenChange.mock.calls.length).toBe(0);
    expect(reasonBox()).not.toBeNull();
    expect(submitButton()?.disabled).toBe(true);
  });
});
