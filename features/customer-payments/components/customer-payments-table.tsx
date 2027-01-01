'use client';

/**
 * A page of customer payments. Each payment number opens the payment's page,
 * where a reversal can be asked for.
 */
import { formatDateMedium } from '@/lib/utils/date-utils';
import Link from 'next/link';
import { Receipt } from 'lucide-react';
import type { Payment } from '@tornotron/echno-core/finance/types';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/shadcn/table';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/shadcn/empty';
import { formatRupees } from '@/lib/utils/currency';
import { routes } from '@/nav';
import { invoiceNumbersOf } from '../lib';
import { CustomerPaymentStatusBadge } from './customer-payment-status-badge';

interface CustomerPaymentsTableProps {
  payments: Payment[];
  emptyTitle: string;
  emptyDescription: string;
  /** Leaves out the customer and invoice columns, for a table under one invoice. */
  compact?: boolean;
}

export function CustomerPaymentsTable({
  payments,
  emptyTitle,
  emptyDescription,
  compact = false,
}: CustomerPaymentsTableProps) {
  if (payments.length === 0) {
    return (
      <Empty variant="default">
        <EmptyMedia variant="icon">
          <Receipt className="h-6 w-6" />
        </EmptyMedia>
        <EmptyHeader>
          <EmptyTitle>{emptyTitle}</EmptyTitle>
          <EmptyDescription>{emptyDescription}</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Payment</TableHead>
          <TableHead>Date</TableHead>
          {!compact && <TableHead>Customer</TableHead>}
          {!compact && <TableHead>Invoices</TableHead>}
          <TableHead className="text-right">Amount</TableHead>
          <TableHead>Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {payments.map((payment) => (
          <TableRow key={payment.id} data-testid="customer-payment-row">
            <TableCell>
              <Link
                href={routes.finance.customerPayments.detail(payment.id).href}
                className="font-medium underline-offset-2 hover:underline"
              >
                {payment.paymentNumber || 'Payment'}
              </Link>
              {payment.externalReference && (
                <span className="text-muted-foreground block text-xs">
                  {payment.externalReference}
                </span>
              )}
            </TableCell>
            <TableCell className="whitespace-nowrap">
              {formatDateMedium(payment.paymentDate, '—')}
            </TableCell>
            {!compact && <TableCell>{payment.customerName ?? '—'}</TableCell>}
            {!compact && (
              <TableCell className="text-sm">
                {invoiceNumbersOf(payment) || '—'}
              </TableCell>
            )}
            <TableCell className="text-right whitespace-nowrap tabular-nums">
              {formatRupees(payment.amount)}
            </TableCell>
            <TableCell>
              <CustomerPaymentStatusBadge status={payment.status} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
