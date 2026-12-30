'use client';

/**
 * The customer payments allocated to one invoice, under its row in the
 * customer invoice list. Read only while the row is open, a few at a time,
 * with a link to the full list filtered to the invoice.
 */
import Link from 'next/link';
import { Loader2 } from 'lucide-react';
import { useFinancePayments } from '@tornotron/echno-core/finance/hooks';
import { Button } from '@/components/shadcn/button';
import { routes } from '@/nav';
import { CustomerPaymentsTable } from './customer-payments-table';

/** How many payments the section shows before pointing at the list. */
export const INVOICE_PAYMENTS_SHOWN = 5;

/** The list page, filtered to one invoice and naming it in the filter chip. */
export function invoicePaymentsHref(
  invoiceId: string,
  invoiceNumber: string
): string {
  const query = new URLSearchParams({ invoiceId, invoice: invoiceNumber });
  return `${routes.finance.customerPayments.href}?${query.toString()}`;
}

export function InvoicePayments({
  invoiceId,
  invoiceNumber,
}: {
  invoiceId: string;
  invoiceNumber: string;
}) {
  const { data, isLoading, isError } = useFinancePayments({
    invoiceId,
    pageSize: INVOICE_PAYMENTS_SHOWN,
  });

  return (
    <div className="space-y-2">
      <h4 className="text-sm font-medium">Payments received</h4>
      {isLoading ? (
        <Loader2 className="text-muted-foreground h-4 w-4 animate-spin" />
      ) : isError ? (
        <p role="alert" className="text-destructive text-sm">
          Could not load the payments on this invoice.
        </p>
      ) : (
        <>
          <CustomerPaymentsTable
            compact
            payments={data?.content ?? []}
            emptyTitle="No payments yet"
            emptyDescription="A payment recorded against this invoice appears here."
          />
          {data && data.totalElements > INVOICE_PAYMENTS_SHOWN && (
            <Button asChild variant="link" className="px-0">
              <Link href={invoicePaymentsHref(invoiceId, invoiceNumber)}>
                See all {data.totalElements} payments
              </Link>
            </Button>
          )}
        </>
      )}
    </div>
  );
}
