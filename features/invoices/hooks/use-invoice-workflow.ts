'use client';

import { useQueryClient } from '@tanstack/react-query';
import {
  useSubmitConstructionInvoice,
  useApproveConstructionInvoice,
  useCancelConstructionInvoice,
  useRecordConstructionInvoicePayment,
} from '@tornotron/echno-core/finance/hooks';
import type { ConstructionInvoice } from '@tornotron/echno-core/finance/types';
import { getErrorMessage, getErrorTitle } from '@tornotron/echno-core';
import { invoiceKeys } from '@/hooks/invoices';
import { toast } from '@/lib/styles/toast-styles';
import { useCan } from '@/hooks/use-can';
import {
  FINANCE_APPROVE_ACCESS,
  FINANCE_CREATE_ACCESS,
  FINANCE_EDIT_ACCESS,
} from '@/nav/access/roles';

const showError = (fallback: string) => (error: unknown) => {
  toast.error(getErrorTitle(error, fallback), {
    description: getErrorMessage(error),
  });
};

/**
 * Wires the construction-invoice approval workflow to the echno-core mutation
 * hooks and keeps the web app's local invoice caches in step.
 *
 * The list and detail views read through the app's own `invoiceKeys`, while the
 * core hooks seed and invalidate their own `financeKeys`. Each action therefore
 * layers a per-call `onSuccess` that seeds the returned invoice into the local
 * detail cache and invalidates the local list so both views reflect the new
 * status without a manual refresh. Errors surface as a toast; the server is the
 * final authority on permission, so a 403 becomes an error toast here.
 */
export function useInvoiceWorkflow() {
  const queryClient = useQueryClient();
  // One access-matrix permission per backend check: submitting and
  // cancelling are finance:edit, approving finance:approve, recording a
  // payment finance:create. The backend still 403s anything else.
  const { allowed: canEdit } = useCan(FINANCE_EDIT_ACCESS);
  const { allowed: canApprove } = useCan(FINANCE_APPROVE_ACCESS);
  const { allowed: canRecordPayment } = useCan(FINANCE_CREATE_ACCESS);

  const submitMutation = useSubmitConstructionInvoice();
  const approveMutation = useApproveConstructionInvoice();
  const cancelMutation = useCancelConstructionInvoice();
  const recordPaymentMutation = useRecordConstructionInvoicePayment();

  const sync = (updated: ConstructionInvoice) => {
    queryClient.setQueryData(invoiceKeys.detail(updated.id), updated);
    queryClient.invalidateQueries({ queryKey: invoiceKeys.lists() });
  };

  // A failed action refetches the document. The commonest way for one of these
  // to fail is that somebody else decided the invoice first: the copy this
  // screen holds still carries the old status and still offers the action, so
  // without a refetch every further click repeats the same 400. This is the
  // shape #344 fixed on stock adjustments and leave; the construction invoice
  // has the same two-manager race on every one of its transitions.
  const desync = (id: string) => {
    queryClient.invalidateQueries({ queryKey: invoiceKeys.detail(id) });
  };

  const showErrorAndDesync =
    (fallback: string, id: string) => (error: unknown) => {
      desync(id);
      showError(fallback)(error);
    };

  interface ActionCallbacks {
    onDone?: () => void;
  }

  const submit = (id: string, cb: ActionCallbacks = {}) => {
    submitMutation.mutate(id, {
      onSuccess: (data) => {
        sync(data);
        toast.success('Invoice submitted', {
          description: 'The invoice was sent for approval.',
        });
        cb.onDone?.();
      },
      onError: showErrorAndDesync('Failed to submit invoice', id),
    });
  };

  const approve = (id: string, cb: ActionCallbacks = {}) => {
    approveMutation.mutate(id, {
      onSuccess: (data) => {
        sync(data);
        toast.success('Invoice approved', {
          description: 'The ledger entry was posted.',
        });
        cb.onDone?.();
      },
      onError: showErrorAndDesync('Failed to approve invoice', id),
    });
  };

  const cancel = (id: string, reason: string, cb: ActionCallbacks = {}) => {
    cancelMutation.mutate(
      { id, reason },
      {
        onSuccess: (data) => {
          sync(data);
          toast.success('Invoice cancelled', {
            description: 'A reversal entry was posted.',
          });
          cb.onDone?.();
        },
        onError: showErrorAndDesync('Failed to cancel invoice', id),
      }
    );
  };

  const recordPayment = (
    id: string,
    amount: number,
    cb: ActionCallbacks = {}
  ) => {
    recordPaymentMutation.mutate(
      { id, amount },
      {
        onSuccess: (data) => {
          sync(data);
          toast.success('Payment recorded', {
            description: 'The payment was applied to the invoice.',
          });
          cb.onDone?.();
        },
        onError: showErrorAndDesync('Failed to record payment', id),
      }
    );
  };

  return {
    canEdit,
    canApprove,
    canRecordPayment,
    submit,
    approve,
    cancel,
    recordPayment,
    isSubmitting: submitMutation.isPending,
    isApproving: approveMutation.isPending,
    isCancelling: cancelMutation.isPending,
    isRecordingPayment: recordPaymentMutation.isPending,
  };
}
