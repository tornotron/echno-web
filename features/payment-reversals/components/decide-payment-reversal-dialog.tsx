'use client';

/**
 * Confirms one decision on a payment reversal request: the first approval,
 * the second approval, a rejection (which asks for the reason the server
 * requires) or the requester's withdrawal.
 */
import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import {
  PAYMENT_REVERSAL_REJECTION_REASON_MAX,
  reversiblePaymentTypeLabels,
  type PaymentReversal,
} from '@tornotron/echno-core/payment-reversals/types';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/shadcn/alert-dialog';
import { Label } from '@/components/shadcn/label';
import { Textarea } from '@/components/shadcn/textarea';
import { formatRupees } from '@/lib/utils/currency';
import { paymentLabel, type PaymentReversalAction } from '../lib';

interface DecidePaymentReversalDialogProps {
  reversal: PaymentReversal | null;
  action: PaymentReversalAction | null;
  onOpenChange: (open: boolean) => void;
  /** Called with the reason on a rejection, and with nothing otherwise. */
  onConfirm: (
    reversal: PaymentReversal,
    action: PaymentReversalAction,
    reason?: string
  ) => void;
  isPending: boolean;
}

export function DecidePaymentReversalDialog({
  reversal,
  action,
  onOpenChange,
  onConfirm,
  isPending,
}: DecidePaymentReversalDialogProps) {
  const open = reversal !== null && action !== null;
  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (isPending && !next) return;
        onOpenChange(next);
      }}
    >
      <AlertDialogContent>
        {open && (
          <DecisionForm
            reversal={reversal}
            action={action}
            onConfirm={onConfirm}
            isPending={isPending}
          />
        )}
      </AlertDialogContent>
    </AlertDialog>
  );
}

const TITLES: Record<PaymentReversalAction, string> = {
  approve: 'Approve this reversal',
  'second-approval': 'Give the second approval',
  reject: 'Reject this reversal',
  cancel: 'Withdraw this request',
};

const CONFIRM: Record<PaymentReversalAction, string> = {
  approve: 'Approve',
  'second-approval': 'Approve and reverse it',
  reject: 'Reject',
  cancel: 'Withdraw request',
};

function consequence(
  reversal: PaymentReversal,
  action: PaymentReversalAction
): string {
  // "Customer receipt PMT-0031" opens a sentence; mid-sentence the kind is
  // lower case and the number is left as it is.
  const what = paymentLabel(reversal);
  const whatInline = `${reversiblePaymentTypeLabels[reversal.paymentType].toLowerCase()} ${reversal.paymentNumber}`;
  switch (action) {
    case 'approve': {
      return reversal.needsSecondApproval
        ? `${what} is applied to ${reversal.billCount} bills, so your approval is the first of two. It is reversed once someone else gives the second approval.`
        : `${what} will be reversed: it is marked reversed and any ledger entry it posted is countered. It stays on record.`;
    }
    case 'second-approval': {
      return `${what} will be reversed: it is marked reversed and any ledger entry it posted is countered. It stays on record.`;
    }
    case 'reject': {
      return `${what} stays as it is. The refusal and your reason stay on the request.`;
    }
    case 'cancel': {
      return `Your request to reverse ${whatInline} is withdrawn. The payment stays as it is, and the withdrawn request stays on record.`;
    }
  }
}

function DecisionForm({
  reversal,
  action,
  onConfirm,
  isPending,
}: {
  reversal: PaymentReversal;
  action: PaymentReversalAction;
  onConfirm: DecidePaymentReversalDialogProps['onConfirm'];
  isPending: boolean;
}) {
  const [reason, setReason] = useState('');
  const needsReason = action === 'reject';
  const ready = !needsReason || reason.trim().length > 0;

  return (
    <>
      <AlertDialogHeader>
        <AlertDialogTitle>{TITLES[action]}</AlertDialogTitle>
        <AlertDialogDescription asChild>
          <div className="space-y-3">
            <p>{consequence(reversal, action)}</p>
            <p className="text-muted-foreground">
              {formatRupees(reversal.amount)}. Requested by{' '}
              {reversal.requestedByName ?? 'the requester'}: {reversal.reason}
            </p>
            {reversal.firstApprovedByName && (
              <p className="text-muted-foreground">
                First approved by {reversal.firstApprovedByName}.
              </p>
            )}
          </div>
        </AlertDialogDescription>
      </AlertDialogHeader>
      {needsReason && (
        <div className="space-y-1">
          <Label htmlFor="payment-reversal-rejection-reason">Reason</Label>
          <Textarea
            id="payment-reversal-rejection-reason"
            value={reason}
            maxLength={PAYMENT_REVERSAL_REJECTION_REASON_MAX}
            placeholder="Why the reversal is refused"
            onChange={(event) => setReason(event.target.value)}
          />
        </div>
      )}
      <AlertDialogFooter>
        <AlertDialogCancel disabled={isPending}>Back</AlertDialogCancel>
        <AlertDialogAction
          onClick={(event) => {
            event.preventDefault();
            onConfirm(
              reversal,
              action,
              needsReason ? reason.trim() : undefined
            );
          }}
          disabled={isPending || !ready}
        >
          {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {CONFIRM[action]}
        </AlertDialogAction>
      </AlertDialogFooter>
    </>
  );
}
