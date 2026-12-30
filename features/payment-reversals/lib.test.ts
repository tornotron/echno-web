/**
 * Which decisions a reader is offered on a payment reversal request. The
 * rules are the product owner's: the person who raised a request never
 * approves it at either stage, the second approver is not the first, and
 * only the requester withdraws.
 */
import { describe, expect, test } from 'bun:test';
import {
  PaymentReversalStatus,
  ReversiblePaymentType,
} from '@tornotron/echno-core/payment-reversals/types';
import { routes } from '@/nav';
import {
  CONSTRUCTION_INVOICES_ACCESS,
  FINANCE_LEDGER_ACCESS,
} from '@/nav/access/roles';
import {
  paymentLink,
  paymentReversalActions,
  type PaymentReversalReader,
} from './lib';

const REQUESTER = 7;
const FINANCE_MANAGER = 3;
const DIRECTOR = 9;

const pending = {
  status: PaymentReversalStatus.pending,
  requestedBy: REQUESTER,
  firstApprovedBy: undefined,
};

const awaiting = {
  status: PaymentReversalStatus.awaitingSecondApproval,
  requestedBy: REQUESTER,
  firstApprovedBy: FINANCE_MANAGER,
};

function reader(over: Partial<PaymentReversalReader>): PaymentReversalReader {
  return {
    userId: undefined,
    canCreate: false,
    canApprove: false,
    canApproveMultiBill: false,
    ...over,
  };
}

describe('a pending request', () => {
  test('a finance manager may approve or reject it', () => {
    expect(
      paymentReversalActions(
        pending,
        reader({ userId: FINANCE_MANAGER, canApprove: true })
      )
    ).toEqual(['approve', 'reject']);
  });

  test('the requester never sees approve, even holding the permission', () => {
    const actions = paymentReversalActions(
      pending,
      reader({ userId: REQUESTER, canApprove: true, canCreate: true })
    );
    expect(actions).not.toContain('approve');
    expect(actions).not.toContain('reject');
    expect(actions).toEqual(['cancel']);
  });

  test('someone with only the second approval cannot take the first', () => {
    expect(
      paymentReversalActions(
        pending,
        reader({ userId: DIRECTOR, canApproveMultiBill: true })
      )
    ).toEqual([]);
  });

  test('a reader whose identity has not loaded is offered nothing', () => {
    expect(
      paymentReversalActions(
        pending,
        reader({ canApprove: true, canCreate: true })
      )
    ).toEqual([]);
  });
});

describe('a request waiting for its second approval', () => {
  test('a different holder of approve-multi-bill may give it or reject', () => {
    expect(
      paymentReversalActions(
        awaiting,
        reader({ userId: DIRECTOR, canApproveMultiBill: true })
      )
    ).toEqual(['second-approval', 'reject']);
  });

  test('the first approver cannot give the second', () => {
    const actions = paymentReversalActions(
      awaiting,
      reader({
        userId: FINANCE_MANAGER,
        canApprove: true,
        canApproveMultiBill: true,
      })
    );
    expect(actions).not.toContain('second-approval');
  });

  test('the requester cannot give it either, and may still withdraw', () => {
    expect(
      paymentReversalActions(
        awaiting,
        reader({
          userId: REQUESTER,
          canApproveMultiBill: true,
          canCreate: true,
        })
      )
    ).toEqual(['cancel']);
  });

  test('the first approval permission alone does nothing here', () => {
    expect(
      paymentReversalActions(
        awaiting,
        reader({ userId: DIRECTOR, canApprove: true })
      )
    ).toEqual([]);
  });
});

describe('a decided request', () => {
  test.each([
    PaymentReversalStatus.approved,
    PaymentReversalStatus.rejected,
    PaymentReversalStatus.cancelled,
  ])('%s offers nothing to anyone', (status) => {
    const everything = {
      canApprove: true,
      canApproveMultiBill: true,
      canCreate: true,
    };
    expect(
      paymentReversalActions(
        { ...pending, status },
        reader({ userId: REQUESTER, ...everything })
      )
    ).toEqual([]);
    expect(
      paymentReversalActions(
        { ...pending, status },
        reader({ userId: DIRECTOR, ...everything })
      )
    ).toEqual([]);
  });
});

describe('where the payment a request names is opened', () => {
  const paymentId = 'a1b2c3d4-0000-4000-8000-000000000002';

  test('a customer receipt opens its payment page, gated on the ledger', () => {
    expect(
      paymentLink({
        paymentType: ReversiblePaymentType.customerReceipt,
        paymentId,
      })
    ).toEqual({
      href: routes.finance.customerPayments.detail(paymentId).href,
      access: FINANCE_LEDGER_ACCESS,
    });
  });

  test('a construction payment opens its voucher', () => {
    expect(
      paymentLink({
        paymentType: ReversiblePaymentType.constructionPayment,
        paymentId,
      })
    ).toEqual({
      href: routes.finance.payments.detail(paymentId).href,
      access: CONSTRUCTION_INVOICES_ACCESS,
    });
  });

  test('a contractor bill payment opens the bill it pays, with no gate', () => {
    const billId = 'b1b2c3d4-0000-4000-8000-000000000009';
    expect(
      paymentLink({
        paymentType: ReversiblePaymentType.contractBillPayment,
        paymentId,
        billId,
      })
    ).toEqual({ href: routes.inspections.billing.bills.detail(billId).href });
  });

  test('a contractor bill payment with no bill id has no link', () => {
    expect(
      paymentLink({
        paymentType: ReversiblePaymentType.contractBillPayment,
        paymentId,
      })
    ).toBeUndefined();
  });
});
