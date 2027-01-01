'use client';

import { useRouter } from 'next/navigation';
import { AlertCircle, ArrowLeft } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/shadcn/alert';
import { Button } from '@/components/shadcn/button';
import { PageHeader } from '@/components/common';
import { routes } from '@/nav';
import { useCan } from '@/hooks/use-can';
import { FINANCE_LEDGER_ACCESS } from '@/nav/access/roles';
import { InvoiceStatus } from '@tornotron/echno-core/finance/types';
import { CustomerInvoicesView } from '@/features/customer-invoices';
import { InvoicePayments } from '@/features/customer-payments';

export default function CustomerInvoicesPage() {
  const router = useRouter();
  const { allowed, isLoading } = useCan(FINANCE_LEDGER_ACCESS);

  if (isLoading) {
    return null;
  }

  // Listing the invoices on InvoiceControllerWeb asks finance:read, so a
  // caller without it cannot even list them.
  if (!allowed) {
    return (
      <div className="space-y-4">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Access Denied</AlertTitle>
          <AlertDescription>
            You don&apos;t have permission to view customer invoices. They are
            restricted to roles your organization has given this permission.
          </AlertDescription>
        </Alert>
        <Button
          variant="outline"
          onClick={() => router.push(routes.finance.href)}
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Finance
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title="Customer Invoices"
        description="Receivables raised to customers, from draft to payment."
        help={
          <>
            <p>
              A draft posts nothing until it is issued. Issuing debits Accounts
              Receivable, and cancelling an issued invoice reverses that entry.
            </p>
            <p>
              An invoice with a payment against it is corrected with a credit
              note instead.
            </p>
          </>
        }
      />
      <CustomerInvoicesView
        renderInvoiceDetail={(invoice) =>
          invoice.status !== InvoiceStatus.DRAFT && (
            <InvoicePayments
              invoiceId={invoice.id}
              invoiceNumber={invoice.invoiceNumber}
            />
          )
        }
      />
    </div>
  );
}
