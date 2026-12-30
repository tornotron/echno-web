'use client';

/**
 * The decision flow on the payment reversals list: which request is being
 * decided and how, the mutation behind each decision, and the toasts that
 * report it. A refusal from the server (the requester approving, the first
 * approver giving the second approval, a payment that changed since) is
 * shown with the server's own message.
 */
import { useCallback, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { getErrorMessage, getErrorTitle } from '@tornotron/echno-core';
import {
  PaymentReversalStatus,
  type PaymentReversal,
} from '@tornotron/echno-core/payment-reversals/types';
import {
  useApprovePaymentReversal,
  useCancelPaymentReversal,
  useRejectPaymentReversal,
  useSecondApprovePaymentReversal,
} from '@tornotron/echno-core/payment-reversals/hooks';
import { toast } from '@/lib/styles/toast-styles';
import type { PaymentReversalAction } from '../lib';
import { invalidatePaymentScreens } from '@/components/shared/payment-reversals';

const FAILURE_TITLES: Record<PaymentReversalAction, string> = {
  approve: 'Could not approve the reversal',
  'second-approval': 'Could not give the second approval',
  reject: 'Could not reject the reversal',
  cancel: 'Could not withdraw the request',
};

function successToast(action: PaymentReversalAction, result: PaymentReversal) {
  if (result.status === PaymentReversalStatus.awaitingSecondApproval) {
    toast.success('First approval given', {
      description:
        'The payment is applied to more than one bill. It is reversed once someone else gives the second approval.',
    });
    return;
  }
  switch (action) {
    case 'approve':
    case 'second-approval': {
      toast.success('Payment reversed', {
        description:
          'It is marked reversed, and any ledger entry it posted was countered.',
      });
      return;
    }
    case 'reject': {
      toast.success('Reversal rejected', {
        description: 'The refusal and your reason are kept on the request.',
      });
      return;
    }
    case 'cancel': {
      toast.success('Request withdrawn');
      return;
    }
  }
}

export function usePaymentReversalDecision() {
  const queryClient = useQueryClient();
  const approve = useApprovePaymentReversal();
  const secondApprove = useSecondApprovePaymentReversal();
  const reject = useRejectPaymentReversal();
  const cancel = useCancelPaymentReversal();
  const [target, setTarget] = useState<PaymentReversal | null>(null);
  const [action, setAction] = useState<PaymentReversalAction | null>(null);

  const open = useCallback(
    (reversal: PaymentReversal, next: PaymentReversalAction) => {
      setTarget(reversal);
      setAction(next);
    },
    []
  );

  const close = useCallback(() => {
    setTarget(null);
    setAction(null);
  }, []);

  const confirm = useCallback(
    (
      reversal: PaymentReversal,
      chosen: PaymentReversalAction,
      reason?: string
    ) => {
      const handlers = {
        onSuccess: (result: PaymentReversal) => {
          close();
          invalidatePaymentScreens(queryClient);
          successToast(chosen, result);
        },
        onError: (error: unknown) => {
          toast.error(getErrorTitle(error, FAILURE_TITLES[chosen]), {
            description: getErrorMessage(error),
          });
        },
      };
      switch (chosen) {
        case 'approve': {
          approve.mutate(reversal.id, handlers);
          return;
        }
        case 'second-approval': {
          secondApprove.mutate(reversal.id, handlers);
          return;
        }
        case 'reject': {
          reject.mutate(
            { id: reversal.id, dto: { reason: reason ?? '' } },
            handlers
          );
          return;
        }
        case 'cancel': {
          cancel.mutate(reversal.id, handlers);
          return;
        }
      }
    },
    [approve, secondApprove, reject, cancel, close, queryClient]
  );

  return {
    target,
    action,
    open,
    close,
    confirm,
    isPending:
      approve.isPending ||
      secondApprove.isPending ||
      reject.isPending ||
      cancel.isPending,
  };
}
