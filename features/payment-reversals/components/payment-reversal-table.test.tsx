/**
 * The list draws only the decisions the reader may take on each row: the
 * requester sees Withdraw and never Approve, the finance manager sees Approve
 * and Reject on a pending request, and only a different holder of the second
 * approval sees it on a request waiting for one. Clicking a button hands the
 * row and the decision to the page.
 *
 * Contractor bill payments are used throughout because their rows link to
 * the bill without a gate, so the table renders without the access queries a
 * gated link reads.
 */
import { afterEach, describe, expect, mock, test } from 'bun:test';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import {
  PaymentReversalStatus,
  ReversiblePaymentType,
  type PaymentReversal,
} from '@tornotron/echno-core/payment-reversals/types';

import { routes } from '@/nav';
import { PaymentReversalTable } from './payment-reversal-table';
import type { PaymentReversalReader } from '../lib';

const REQUESTER = 7;
const FINANCE_MANAGER = 3;
const DIRECTOR = 9;

const onAction = mock((..._args: unknown[]) => {});

afterEach(() => {
  cleanup();
  onAction.mockClear();
});

function reversal(over: Partial<PaymentReversal> = {}): PaymentReversal {
  return {
    id: 'a1b2c3d4-0000-4000-8000-000000000001',
    paymentType: ReversiblePaymentType.contractBillPayment,
    paymentId: 'a1b2c3d4-0000-4000-8000-000000000002',
    paymentNumber: 'BILL-0042 / UTR123',
    amount: 20_000,
    billCount: 1,
    needsSecondApproval: false,
    status: PaymentReversalStatus.pending,
    reason: 'Paid to the wrong account',
    requestedBy: REQUESTER,
    requestedByName: 'Ravi Kumar',
    requestedAt: '2026-12-30T10:15:00',
    ...over,
  };
}

const NOBODY: PaymentReversalReader = {
  userId: undefined,
  canCreate: false,
  canApprove: false,
  canApproveMultiBill: false,
};

function show(rows: PaymentReversal[], reader: Partial<PaymentReversalReader>) {
  render(
    <PaymentReversalTable
      reversals={rows}
      reader={{ ...NOBODY, ...reader }}
      onAction={onAction}
      emptyTitle="Nothing here"
      emptyDescription="No requests."
    />
  );
}

function buttonLabels(): string[] {
  return [...document.body.querySelectorAll('button')].map(
    (b) => b.textContent?.trim() ?? ''
  );
}

function click(label: string) {
  const button = [...document.body.querySelectorAll('button')].find(
    (b) => b.textContent?.trim() === label
  );
  act(() => {
    fireEvent.click(button!);
  });
}

describe('the actions on each row', () => {
  test('a finance manager sees Approve and Reject on a pending request', () => {
    show([reversal()], { userId: FINANCE_MANAGER, canApprove: true });
    expect(buttonLabels()).toEqual(['Reject', 'Approve']);

    click('Approve');
    expect(onAction.mock.calls.length).toBe(1);
    expect(onAction.mock.calls[0]?.[1]).toBe('approve');
  });

  test('the requester sees Withdraw and never Approve, even holding approve', () => {
    show([reversal()], {
      userId: REQUESTER,
      canApprove: true,
      canApproveMultiBill: true,
      canCreate: true,
    });
    expect(buttonLabels()).toEqual(['Withdraw']);
    expect(document.body.textContent?.includes('(you)')).toBe(true);

    click('Withdraw');
    expect(onAction.mock.calls[0]?.[1]).toBe('cancel');
  });

  test('the second approval is offered to a different holder only', () => {
    const waiting = reversal({
      status: PaymentReversalStatus.awaitingSecondApproval,
      needsSecondApproval: true,
      billCount: 2,
      firstApprovedBy: FINANCE_MANAGER,
      firstApprovedByName: 'Meera N',
    });

    show([waiting], { userId: DIRECTOR, canApproveMultiBill: true });
    expect(buttonLabels()).toEqual(['Reject', 'Second approval']);
    click('Second approval');
    expect(onAction.mock.calls[0]?.[1]).toBe('second-approval');
    cleanup();

    show([waiting], {
      userId: FINANCE_MANAGER,
      canApprove: true,
      canApproveMultiBill: true,
    });
    expect(buttonLabels()).not.toContain('Second approval');
  });

  test('a reader without a decision permission sees no buttons', () => {
    show([reversal()], { userId: DIRECTOR });
    expect(buttonLabels()).toEqual([]);
  });

  test('a decided request shows who decided it in place of buttons', () => {
    show(
      [
        reversal({
          status: PaymentReversalStatus.rejected,
          decidedByName: 'Meera N',
          decisionNote: 'The payment is correct',
        }),
      ],
      { userId: FINANCE_MANAGER, canApprove: true }
    );
    expect(buttonLabels()).toEqual([]);
    expect(document.body.textContent?.includes('Rejected by Meera N')).toBe(
      true
    );
    expect(document.body.textContent?.includes('The payment is correct')).toBe(
      true
    );
  });

  test('each row shows the payment, amount, requester, reason and status', () => {
    show([reversal()], { userId: FINANCE_MANAGER });
    const text = document.body.textContent ?? '';
    expect(text.includes('BILL-0042 / UTR123')).toBe(true);
    expect(text.includes('20,000')).toBe(true);
    expect(text.includes('Ravi Kumar')).toBe(true);
    expect(text.includes('Paid to the wrong account')).toBe(true);
    expect(text.includes('Pending')).toBe(true);
  });

  test('a contractor bill payment links to the bill it pays', () => {
    const billId = 'b1b2c3d4-0000-4000-8000-000000000009';
    show([reversal({ billId })], { userId: FINANCE_MANAGER });
    const link = document.body.querySelector('a');
    expect(link?.textContent).toBe('BILL-0042 / UTR123');
    expect(link?.getAttribute('href')).toBe(
      routes.inspections.billing.bills.detail(billId).href
    );
  });

  test('without a bill id the payment is named and not linked', () => {
    show([reversal()], { userId: FINANCE_MANAGER });
    expect(document.body.querySelector('a')).toBeNull();
    expect(document.body.textContent?.includes('BILL-0042 / UTR123')).toBe(
      true
    );
  });

  test('an empty page says so', () => {
    show([], { userId: FINANCE_MANAGER });
    expect(document.body.textContent?.includes('Nothing here')).toBe(true);
  });
});
