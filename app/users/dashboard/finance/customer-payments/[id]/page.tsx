'use client';

import { formatDateMedium } from '@/lib/utils/date-utils';
import { use } from 'react';
import Link from 'next/link';
import {
  Building,
  Calendar,
  FileText,
  Hash,
  Receipt,
  User,
} from 'lucide-react';
import { useFinancePayment } from '@tornotron/echno-core/finance/hooks';
import { CustomerPaymentStatus } from '@tornotron/echno-core/finance/types';
import {
  ReversiblePaymentType,
  paymentReversalStatusBadgeColors,
  paymentReversalStatusLabels,
} from '@tornotron/echno-core/payment-reversals/types';
import { usePaymentReversals } from '@tornotron/echno-core/payment-reversals/hooks';
import { Badge } from '@/components/shadcn/badge';
import { Button } from '@/components/shadcn/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/shadcn/card';
import {
  Empty,
  EmptyDescription,
  EmptyErrorMedia,
  EmptyHeader,
  EmptyTitle,
} from '@/components/shadcn/empty';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/shadcn/table';
import { PageHeader } from '@/components/common';
import { AccessGate } from '@/components/common/access-gate';
import {
  DetailField,
  DetailFieldGrid,
} from '@/components/shared/detail-summary';
import { useCan } from '@/hooks/use-can';
import { formatRupees } from '@/lib/utils/currency';
import { routes } from '@/nav';
import {
  FINANCE_LEDGER_ACCESS,
  PAYMENT_REVERSALS_READ_ACCESS,
} from '@/nav/access/roles';
import { RequestPaymentReversalButton } from '@/components/shared/payment-reversals';
import { CustomerPaymentStatusBadge } from '@/features/customer-payments';
import { PageSkeleton } from '@/components/common/page-skeleton';

interface CustomerPaymentPageProps {
  params: Promise<{ id: string }>;
}

/**
 * One payment received from a customer (`GET /finance/payments/web/{id}`):
 * what came in, where it landed and which invoices it settled, with the
 * reversal requests raised on it. Reached from the customer payments list,
 * from an invoice's payments, from the journal entry the receipt posted and
 * from the payment reversals list.
 */
function CustomerPaymentPageContent({ params }: CustomerPaymentPageProps) {
  const { id } = use(params);
  const { data: payment, isLoading, isError } = useFinancePayment(id);
  const { allowed: canReadReversals } = useCan(PAYMENT_REVERSALS_READ_ACCESS);
  const { data: reversals } = usePaymentReversals(
    {
      paymentType: ReversiblePaymentType.customerReceipt,
      paymentId: id,
      pageSize: 20,
    },
    { enabled: canReadReversals && !!id }
  );

  if (isLoading) {
    return <PageSkeleton variant="detail" />;
  }
  if (isError || !payment) {
    return (
      <Empty variant="default">
        <EmptyErrorMedia>
          <Receipt className="size-6" />
        </EmptyErrorMedia>
        <EmptyHeader>
          <EmptyTitle>Could not load this payment</EmptyTitle>
          <EmptyDescription>
            It may not exist in this organization, or the request failed.
          </EmptyDescription>
        </EmptyHeader>
        <Button asChild>
          <Link href={routes.finance.customerPayments.href}>
            Back to Customer Payments
          </Link>
        </Button>
      </Empty>
    );
  }

  const reversed = payment.status === CustomerPaymentStatus.REVERSED;

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title={payment.paymentNumber || 'Customer payment'}
        description={
          payment.customerName
            ? `Received from ${payment.customerName}`
            : 'Payment received from a customer'
        }
        actions={
          <>
            <CustomerPaymentStatusBadge status={payment.status} />
            <RequestPaymentReversalButton
              paymentType={ReversiblePaymentType.customerReceipt}
              paymentId={payment.id}
              status={payment.status}
              paymentLabel={`customer receipt ${payment.paymentNumber}`}
            />
          </>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>{formatRupees(payment.amount)}</CardTitle>
        </CardHeader>
        <CardContent>
          <DetailFieldGrid>
            {payment.customerName && (
              <DetailField label="Customer" icon={User}>
                {payment.customerName}
              </DetailField>
            )}
            <DetailField label="Payment date" icon={Calendar}>
              {formatDateMedium(payment.paymentDate, '—')}
            </DetailField>
            {payment.bankName && (
              <DetailField label="Received into" icon={Building}>
                {payment.bankName}
                {payment.bankAccountNumber
                  ? `, ${payment.bankAccountNumber}`
                  : ''}
              </DetailField>
            )}
            {payment.externalReference && (
              <DetailField label="Reference" icon={Hash}>
                {payment.externalReference}
              </DetailField>
            )}
            {payment.notes && (
              <DetailField label="Notes" icon={FileText}>
                {payment.notes}
              </DetailField>
            )}
          </DetailFieldGrid>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Invoices settled</CardTitle>
        </CardHeader>
        <CardContent>
          {payment.allocations.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              This payment is not applied to any invoice.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Invoice</TableHead>
                  <TableHead className="text-right">Amount applied</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payment.allocations.map((allocation) => (
                  <TableRow key={allocation.id}>
                    <TableCell>{allocation.invoiceNumber ?? '—'}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatRupees(allocation.allocatedAmount)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          {reversed && (
            <p className="text-muted-foreground mt-3 text-sm">
              The reversal took these amounts back off the invoices. The rows
              stay here as the record of what the payment settled.
            </p>
          )}
        </CardContent>
      </Card>

      {reversals && reversals.content.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Reversal requests</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="divide-y">
              {reversals.content.map((reversal) => (
                <li
                  key={reversal.id}
                  className="flex flex-col gap-1 py-2 sm:flex-row sm:items-center sm:justify-between"
                >
                  <span className="text-sm">
                    {reversal.requestedByName ?? 'Requester'}: {reversal.reason}
                  </span>
                  <Badge
                    className={
                      paymentReversalStatusBadgeColors[reversal.status]
                    }
                  >
                    {paymentReversalStatusLabels[reversal.status]}
                  </Badge>
                </li>
              ))}
            </ul>
            <Button asChild variant="link" className="px-0">
              <Link href={routes.finance.paymentReversals}>
                Open payment reversals
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default function CustomerPaymentPage(props: CustomerPaymentPageProps) {
  return (
    <AccessGate
      config={FINANCE_LEDGER_ACCESS}
      subject="view customer payments"
      allowed="roles your organization has given this permission"
      backHref={routes.finance.href}
      backLabel="Back to Finance"
    >
      <CustomerPaymentPageContent {...props} />
    </AccessGate>
  );
}
