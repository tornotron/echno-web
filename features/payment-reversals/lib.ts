/**
 * Small helpers shared by the payment reversal screens: where the payment a
 * request names lives, what to call it, and which decisions the reader may
 * take on a request.
 */
import { routes } from '@/nav';
import {
  CONSTRUCTION_INVOICES_ACCESS,
  FINANCE_LEDGER_ACCESS,
  type AccessConfig,
} from '@/nav/access/roles';
import {
  PaymentReversalStatus,
  ReversiblePaymentType,
  reversiblePaymentTypeLabels,
  type PaymentReversal,
} from '@tornotron/echno-core/payment-reversals/types';

/**
 * Where the payment a reversal names can be opened, with the gate of that
 * page, or undefined when it has no page of its own.
 *
 * A contractor bill payment is shown on the bill it pays, which the request
 * names in `billId`. Any member reads a bill, so that link carries no gate.
 * A request from a backend that predates `billId` names no bill, and the row
 * shows the payment without a link.
 */
export function paymentLink(
  reversal: Pick<PaymentReversal, 'paymentType' | 'paymentId' | 'billId'>
): { href: string; access?: AccessConfig } | undefined {
  switch (reversal.paymentType) {
    case ReversiblePaymentType.customerReceipt: {
      return {
        href: routes.finance.customerPayments.detail(reversal.paymentId).href,
        access: FINANCE_LEDGER_ACCESS,
      };
    }
    case ReversiblePaymentType.constructionPayment: {
      return {
        href: routes.finance.payments.detail(reversal.paymentId).href,
        access: CONSTRUCTION_INVOICES_ACCESS,
      };
    }
    case ReversiblePaymentType.contractBillPayment: {
      return reversal.billId
        ? {
            href: routes.inspections.billing.bills.detail(reversal.billId).href,
          }
        : undefined;
    }
  }
}

/** "Customer receipt PMT-2026-0031" and the like. */
export function paymentLabel(
  reversal: Pick<PaymentReversal, 'paymentType' | 'paymentNumber'>
): string {
  return `${reversiblePaymentTypeLabels[reversal.paymentType]} ${reversal.paymentNumber}`;
}

/** A decision the reader can take on a request. */
export type PaymentReversalAction =
  'approve' | 'second-approval' | 'reject' | 'cancel';

/** Who is reading, and what the access matrix lets them do. */
export interface PaymentReversalReader {
  /** The signed-in user's id; undefined while it loads, which offers no decision. */
  userId?: number;
  /** `payment-reversals:create`: raising, and withdrawing one's own. */
  canCreate: boolean;
  /** `payment-reversals:approve`: the first approval, and rejecting a pending request. */
  canApprove: boolean;
  /** `payment-reversals:approve-multi-bill`: the second approval, and rejecting a request waiting for it. */
  canApproveMultiBill: boolean;
}

/**
 * The decisions the reader may take on a request, in the order the buttons
 * are drawn.
 *
 * Mirrors the server's rules so a button is never shown only to be refused:
 * the requester never sees an approval at either stage, the first approver
 * never sees the second approval, rejection follows the permission of the
 * stage the request is waiting on, and only the requester may withdraw. The
 * server still decides; its refusals are shown as they come.
 */
export function paymentReversalActions(
  reversal: Pick<PaymentReversal, 'status' | 'requestedBy' | 'firstApprovedBy'>,
  reader: PaymentReversalReader
): PaymentReversalAction[] {
  if (reader.userId === undefined) return [];
  const own = reversal.requestedBy === reader.userId;
  const actions: PaymentReversalAction[] = [];
  switch (reversal.status) {
    case PaymentReversalStatus.pending: {
      if (reader.canApprove && !own) actions.push('approve', 'reject');
      break;
    }
    case PaymentReversalStatus.awaitingSecondApproval: {
      if (reader.canApproveMultiBill && !own) {
        if (reversal.firstApprovedBy !== reader.userId) {
          actions.push('second-approval');
        }
        actions.push('reject');
      }
      break;
    }
    default: {
      return [];
    }
  }
  if (own && reader.canCreate) actions.push('cancel');
  return actions;
}
