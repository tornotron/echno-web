'use client';

/**
 * Asks why a posted payment should be reversed, then raises the request. The
 * reason is required: it is what the finance manager decides on, and what
 * stays on record once the payment is undone.
 *
 * Kept open while the request is in flight, so a refusal from the server (an
 * open request already on the payment, a journal no longer posted) can be
 * read beside the reason typed.
 */
import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { PAYMENT_REVERSAL_REASON_MAX } from '@tornotron/echno-core/payment-reversals/types';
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

interface RequestPaymentReversalDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** What the payment is called on screen, e.g. "construction payment PMT-0031". */
  paymentLabel: string;
  onRequest: (reason: string) => void;
  isPending: boolean;
}

export function RequestPaymentReversalDialog({
  open,
  onOpenChange,
  paymentLabel,
  onRequest,
  isPending,
}: RequestPaymentReversalDialogProps) {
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
          <ReasonForm
            paymentLabel={paymentLabel}
            onRequest={onRequest}
            isPending={isPending}
          />
        )}
      </AlertDialogContent>
    </AlertDialog>
  );
}

function ReasonForm({
  paymentLabel,
  onRequest,
  isPending,
}: Omit<RequestPaymentReversalDialogProps, 'open' | 'onOpenChange'>) {
  const [reason, setReason] = useState('');
  const reasonGiven = reason.trim().length > 0;

  return (
    <>
      <AlertDialogHeader>
        <AlertDialogTitle>Request a reversal</AlertDialogTitle>
        <AlertDialogDescription asChild>
          <div className="space-y-3">
            <p>
              This asks finance to reverse {paymentLabel}. Nothing changes until
              the request is approved.
            </p>
            <p>
              On approval the payment is marked reversed and any ledger entry it
              posted is countered. It stays on record. A payment applied to more
              than one bill needs a second approval from someone else.
            </p>
          </div>
        </AlertDialogDescription>
      </AlertDialogHeader>

      <div className="space-y-1">
        <Label htmlFor="payment-reversal-reason">Reason</Label>
        <Textarea
          id="payment-reversal-reason"
          value={reason}
          maxLength={PAYMENT_REVERSAL_REASON_MAX}
          placeholder="Why this payment should be reversed"
          onChange={(event) => setReason(event.target.value)}
        />
        <p className="text-muted-foreground text-right text-xs">
          {reason.length}/{PAYMENT_REVERSAL_REASON_MAX}
        </p>
      </div>

      <AlertDialogFooter>
        <AlertDialogCancel disabled={isPending}>Keep it</AlertDialogCancel>
        <AlertDialogAction
          onClick={(event) => {
            event.preventDefault();
            onRequest(reason.trim());
          }}
          disabled={isPending || !reasonGiven}
        >
          {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Request reversal
        </AlertDialogAction>
      </AlertDialogFooter>
    </>
  );
}
