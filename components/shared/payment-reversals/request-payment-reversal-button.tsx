'use client';

/**
 * The "Request reversal" control on a posted payment, used by the customer
 * receipt page, the construction payment voucher page and the contractor bill
 * payment rows.
 *
 * Shown only to a holder of `payment-reversals:create`, and only while the
 * payment is in the status its kind is reversed from (`POSTED`, `COMPLETED`
 * or `SETTLED`). When the reader may list reversals and the payment already
 * has an open request, the control says so in place of the button, which is
 * the same refusal the server would give.
 */
import { useCallback, useState } from 'react';
import { Undo2 } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { getErrorMessage, getErrorTitle } from '@tornotron/echno-core';
import {
  OPEN_PAYMENT_REVERSAL_STATUSES,
  isPaymentReversible,
  type ReversiblePaymentType,
} from '@tornotron/echno-core/payment-reversals/types';
import {
  usePaymentReversals,
  useRequestPaymentReversal,
} from '@tornotron/echno-core/payment-reversals/hooks';
import { Badge } from '@/components/shadcn/badge';
import { Button } from '@/components/shadcn/button';
import { useCan } from '@/hooks/use-can';
import { toast } from '@/lib/styles/toast-styles';
import {
  PAYMENT_REVERSAL_CREATE_ACCESS,
  PAYMENT_REVERSALS_READ_ACCESS,
} from '@/nav/access/roles';
import { invalidatePaymentScreens } from './invalidate-payment-screens';
import { RequestPaymentReversalDialog } from './request-payment-reversal-dialog';

interface RequestPaymentReversalButtonProps {
  paymentType: ReversiblePaymentType;
  paymentId: string;
  /** The payment's own status, as its DTO carries it. */
  status: string | undefined;
  /** What the payment is called on screen, e.g. "construction payment PMT-0031". */
  paymentLabel: string;
}

export function RequestPaymentReversalButton(
  props: RequestPaymentReversalButtonProps
) {
  const { allowed: canCreate } = useCan(PAYMENT_REVERSAL_CREATE_ACCESS);
  const { allowed: canRead } = useCan(PAYMENT_REVERSALS_READ_ACCESS);
  if (!canCreate || !isPaymentReversible(props.paymentType, props.status)) {
    return null;
  }
  return <RequestControl {...props} canRead={canRead} />;
}

/**
 * The control itself, mounted only once the reader may ask and the payment
 * can be reversed, so a screen showing a payment nobody may reverse makes no
 * reversal query at all.
 */
function RequestControl({
  paymentType,
  paymentId,
  paymentLabel,
  canRead,
}: RequestPaymentReversalButtonProps & { canRead: boolean }) {
  const queryClient = useQueryClient();
  const { data: existing } = usePaymentReversals(
    { paymentType, paymentId, pageSize: 5 },
    { enabled: canRead }
  );
  const { mutate, isPending } = useRequestPaymentReversal();
  const [isOpen, setIsOpen] = useState(false);

  const request = useCallback(
    (reason: string) => {
      mutate(
        { paymentType, paymentId, reason },
        {
          onSuccess: () => {
            setIsOpen(false);
            invalidatePaymentScreens(queryClient);
            toast.success('Reversal requested', {
              description:
                'Finance will approve or reject it. Nothing changes until then.',
            });
          },
          onError: (error) => {
            toast.error(
              getErrorTitle(error, 'Could not request the reversal'),
              {
                description: getErrorMessage(error),
              }
            );
          },
        }
      );
    },
    [mutate, paymentType, paymentId, queryClient]
  );

  const open = existing?.content.find((r) =>
    OPEN_PAYMENT_REVERSAL_STATUSES.includes(r.status)
  );
  if (open) {
    return (
      <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300">
        <Undo2 className="mr-1 h-3 w-3" />
        Reversal requested
      </Badge>
    );
  }

  return (
    <>
      <Button
        size="sm"
        variant="outline"
        disabled={isPending}
        onClick={() => setIsOpen(true)}
      >
        <Undo2 className="mr-1.5 h-4 w-4" />
        Request reversal
      </Button>
      <RequestPaymentReversalDialog
        open={isOpen}
        onOpenChange={setIsOpen}
        paymentLabel={paymentLabel}
        onRequest={request}
        isPending={isPending}
      />
    </>
  );
}
