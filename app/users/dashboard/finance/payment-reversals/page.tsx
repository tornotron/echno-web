'use client';

import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useUser } from '@tornotron/echno-core/user/hooks';
import {
  PaymentReversalStatus,
  ReversiblePaymentType,
  paymentReversalStatusLabels,
  reversiblePaymentTypeLabels,
} from '@tornotron/echno-core/payment-reversals/types';
import { usePaymentReversals } from '@tornotron/echno-core/payment-reversals/hooks';
import { Card } from '@/components/shadcn/card';
import { Label } from '@/components/shadcn/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/shadcn/select';
import { PageHeader, Pagination } from '@/components/common';
import { AccessGate } from '@/components/common/access-gate';
import { useCan } from '@/hooks/use-can';
import { routes } from '@/nav';
import {
  PAYMENT_REVERSAL_APPROVE_ACCESS,
  PAYMENT_REVERSAL_CREATE_ACCESS,
  PAYMENT_REVERSAL_SECOND_APPROVAL_ACCESS,
  PAYMENT_REVERSALS_READ_ACCESS,
} from '@/nav/access/roles';
import {
  DecidePaymentReversalDialog,
  PaymentReversalTable,
} from '@/features/payment-reversals/components';
import { usePaymentReversalDecision } from '@/features/payment-reversals/hooks';

const PAGE_SIZE = 20;

/** Sentinel for "no filter": Radix Select cannot hold an empty string value. */
const ALL = 'ALL';

function PaymentReversalsPageContent() {
  const [status, setStatus] = useState<PaymentReversalStatus | typeof ALL>(ALL);
  const [paymentType, setPaymentType] = useState<
    ReversiblePaymentType | typeof ALL
  >(ALL);
  const [page, setPage] = useState(1);
  const { data: currentUser } = useUser();
  const { allowed: canCreate } = useCan(PAYMENT_REVERSAL_CREATE_ACCESS);
  const { allowed: canApprove } = useCan(PAYMENT_REVERSAL_APPROVE_ACCESS);
  const { allowed: canApproveMultiBill } = useCan(
    PAYMENT_REVERSAL_SECOND_APPROVAL_ACCESS
  );
  const decision = usePaymentReversalDecision();

  const { data, isLoading, isError } = usePaymentReversals({
    pageNo: page - 1,
    pageSize: PAGE_SIZE,
    status: status === ALL ? undefined : status,
    paymentType: paymentType === ALL ? undefined : paymentType,
  });

  const filtered = status !== ALL || paymentType !== ALL;

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title="Payment Reversals"
        description="Requests to reverse a posted payment. A project manager asks, finance approves, and a payment applied to more than one bill needs a second approval from someone else. Nobody approves a request they raised."
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="space-y-1">
          <Label htmlFor="payment-reversal-status">Status</Label>
          <Select
            value={status}
            onValueChange={(value) => {
              setStatus(value as PaymentReversalStatus | typeof ALL);
              setPage(1);
            }}
          >
            <SelectTrigger
              id="payment-reversal-status"
              className="w-full sm:w-56"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All statuses</SelectItem>
              {Object.values(PaymentReversalStatus).map((value) => (
                <SelectItem key={value} value={value}>
                  {paymentReversalStatusLabels[value]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="payment-reversal-type">Payment type</Label>
          <Select
            value={paymentType}
            onValueChange={(value) => {
              setPaymentType(value as ReversiblePaymentType | typeof ALL);
              setPage(1);
            }}
          >
            <SelectTrigger
              id="payment-reversal-type"
              className="w-full sm:w-56"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All payment types</SelectItem>
              {Object.values(ReversiblePaymentType).map((value) => (
                <SelectItem key={value} value={value}>
                  {reversiblePaymentTypeLabels[value]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Card className="p-0">
        {isLoading ? (
          <div className="flex items-center justify-center p-12">
            <Loader2 className="text-muted-foreground h-6 w-6 animate-spin" />
          </div>
        ) : isError ? (
          <p role="alert" className="text-destructive p-6 text-sm">
            Could not load the payment reversals. Please try again.
          </p>
        ) : (
          <PaymentReversalTable
            reversals={data?.content ?? []}
            reader={{
              userId: currentUser?.id,
              canCreate,
              canApprove,
              canApproveMultiBill,
            }}
            onAction={decision.open}
            emptyTitle={
              filtered
                ? 'No reversal requests match these filters'
                : 'No reversal requests yet'
            }
            emptyDescription="A request appears here when someone asks for a posted customer receipt, construction payment or contractor bill payment to be reversed."
          />
        )}
      </Card>
      {data && data.totalPages > 1 && (
        <Pagination
          currentPage={page}
          totalPages={data.totalPages}
          onPageChange={setPage}
        />
      )}

      <DecidePaymentReversalDialog
        reversal={decision.target}
        action={decision.action}
        onOpenChange={(open) => {
          if (!open) decision.close();
        }}
        onConfirm={decision.confirm}
        isPending={decision.isPending}
      />
    </div>
  );
}

export default function PaymentReversalsPage() {
  return (
    <AccessGate
      config={PAYMENT_REVERSALS_READ_ACCESS}
      subject="view payment reversals"
      allowed="roles your organization has given this permission"
      backHref={routes.finance.href}
      backLabel="Back to Finance"
    >
      <PaymentReversalsPageContent />
    </AccessGate>
  );
}
