'use client';

import { enumLabel } from '@/lib/utils/enum-label';
import { routes } from '@/nav';
import { use, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useReceiptById, useDeleteReceipt } from '@/hooks/receipts';
import { getErrorMessage } from '@tornotron/echno-core';
import { toast } from '@/lib/styles/toast-styles';
import { Button } from '@/components/shadcn/button';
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
import { Badge } from '@/components/shadcn/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/shadcn/card';
import {
  Receipt as ReceiptIcon,
  Edit,
  Download,
  DollarSign,
  Calendar,
  CreditCard,
  User,
  Building,
  FileText,
  MapPin,
  Hash,
  CheckCircle,
  Paperclip,
  Loader2,
  Trash2,
} from 'lucide-react';
import {
  DetailField,
  DetailFieldGrid,
  DetailSummary,
} from '@/components/shared/detail-summary';
import { StatTile, StatTileGrid } from '@/components/shared/stat-tiles';
import {
  Empty,
  EmptyErrorMedia,
  EmptyHeader,
  EmptyTitle,
  EmptyDescription,
} from '@/components/shadcn/empty';
import { PageHeader } from '@/components/common';
import Link from 'next/link';
import { useEmployeeLookup } from '@tornotron/echno-core/employee/hooks';
import { employeeFilterHref } from '@/hooks/use-employee-filter';
import { employeeReferenceLabel } from '@/lib/utils/user-reference';
import { format } from 'date-fns';
import {
  ReceiptType,
  ReceiptStatus,
  receiptTypeLabels,
  receiptStatusLabels,
} from '@/types/finance/receipt';
import { Can, GatedLink } from '@/components/common/can';
import {
  EXPENSE_EDIT_ACCESS,
  CONSTRUCTION_INVOICES_ACCESS,
  FINANCE_LEDGER_ACCESS,
} from '@/nav/access/roles';

interface ReceiptDetailPageProps {
  params: Promise<{
    id: string;
  }>;
}

function scrollToSection(id: string) {
  document.querySelector(`#${id}`)?.scrollIntoView({ behavior: 'smooth' });
}

const getStatusColor = (status: ReceiptStatus) => {
  switch (status) {
    case ReceiptStatus.issued: {
      return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400';
    }
    case ReceiptStatus.draft: {
      return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400';
    }
    case ReceiptStatus.cancelled: {
      return 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400';
    }
    default: {
      return 'bg-zinc-100 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-400';
    }
  }
};

const getTypeColor = (type: ReceiptType) => {
  switch (type) {
    case ReceiptType.payment: {
      return 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400';
    }
    case ReceiptType.advance: {
      return 'bg-purple-100 text-purple-800 dark:bg-purple-900/20 dark:text-purple-400';
    }
    case ReceiptType.deposit: {
      return 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/20 dark:text-indigo-400';
    }
    case ReceiptType.refund: {
      return 'bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-400';
    }
    default: {
      return 'bg-zinc-100 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-400';
    }
  }
};

export default function ReceiptDetailPage({ params }: ReceiptDetailPageProps) {
  const resolvedParams = use(params);
  const id = Number.parseInt(resolvedParams.id);
  const router = useRouter();
  const { data: receipt, isLoading, isError } = useReceiptById(id);
  const { data: employees = [] } = useEmployeeLookup();
  const deleteReceipt = useDeleteReceipt();
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  async function handleDelete() {
    try {
      await deleteReceipt.mutateAsync(id);
      toast.success('Receipt deleted');
      setConfirmDeleteOpen(false);
      router.push(routes.finance.receipts.href);
    } catch (error) {
      toast.error('Failed to delete receipt', {
        description: getErrorMessage(error),
      });
    }
  }

  /**
   * Names the employee a receipt stamp points at.
   *
   * `issuedBy` is an **employee** id on `ReceiptDto`, and `createdBy` falls back
   * to it, so unlike the approval stamps on an invoice or a stock adjustment
   * these do resolve through the employee lookup and get no server-resolved
   * name. When the lookup has no row the label says employee: calling an
   * employee id a user would be the same mislabelling the name resolution on
   * the other documents exists to stop.
   */
  const getEmployeeName = (employeeId?: number): string => {
    if (!employeeId) return '—';
    const employee = employees.find((e) => e.id === employeeId);
    return employee?.name || employeeReferenceLabel(employeeId);
  };

  if (isLoading)
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-zinc-400" />
      </div>
    );
  if (isError)
    return (
      <Empty variant="default">
        <EmptyErrorMedia>
          <ReceiptIcon className="size-6" />
        </EmptyErrorMedia>
        <EmptyHeader>
          <EmptyTitle>Failed to load receipt</EmptyTitle>
          <EmptyDescription>
            An unexpected error occurred. Please try again.
          </EmptyDescription>
        </EmptyHeader>
        <Button asChild>
          <Link href={routes.finance.receipts.href}>Back to Receipts</Link>
        </Button>
      </Empty>
    );
  if (!receipt)
    return (
      <Empty variant="default">
        <EmptyErrorMedia>
          <ReceiptIcon className="size-6" />
        </EmptyErrorMedia>
        <EmptyHeader>
          <EmptyTitle>Receipt not found</EmptyTitle>
          <EmptyDescription>
            This record may have been deleted or does not exist.
          </EmptyDescription>
        </EmptyHeader>
        <Button asChild>
          <Link href={routes.finance.receipts.href}>Back to Receipts</Link>
        </Button>
      </Empty>
    );

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title={receipt.receiptNumber}
        description={receipt.description}
        actions={
          <>
            <Badge className={getStatusColor(receipt.status)}>
              {receiptStatusLabels[receipt.status]}
            </Badge>
            <Badge className={getTypeColor(receipt.type)}>
              {receiptTypeLabels[receipt.type]}
            </Badge>
            <Button variant="outline">
              <Download className="mr-2 h-4 w-4" />
              Download PDF
            </Button>
            <Can config={EXPENSE_EDIT_ACCESS}>
              <Button asChild>
                <Link href={routes.finance.receipts.detail(receipt.id).edit}>
                  <Edit className="mr-2 h-4 w-4" />
                  Edit
                </Link>
              </Button>
            </Can>
            <Button
              variant="outline"
              className="text-red-600 hover:text-red-700"
              onClick={() => setConfirmDeleteOpen(true)}
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Delete
            </Button>
          </>
        }
      />

      <AlertDialog open={confirmDeleteOpen} onOpenChange={setConfirmDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this receipt?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes {receipt.receiptNumber}. This action
              cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteReceipt.isPending}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                handleDelete();
              }}
              disabled={deleteReceipt.isPending}
              className="bg-red-600 text-white hover:bg-red-700"
            >
              {deleteReceipt.isPending ? 'Deleting...' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <DetailSummary
        title="Receipt details"
        facts={[
          { label: 'From', value: receipt.receivedFrom },
          {
            label: 'Date',
            value: format(receipt.receiptDate, 'dd MMM yyyy'),
          },
          {
            label: 'Method',
            value: receipt.paymentMethod && enumLabel(receipt.paymentMethod),
          },
          { label: 'Reference', value: receipt.referenceNumber },
        ]}
      >
        <DetailFieldGrid>
          <DetailField label="Received From" icon={User}>
            {receipt.receivedFrom}
          </DetailField>
          {receipt.receivedFromAddress && (
            <DetailField label="Address" icon={MapPin}>
              {receipt.receivedFromAddress}
            </DetailField>
          )}
          <DetailField label="Payment Method" icon={CreditCard}>
            {receipt.paymentMethod && enumLabel(receipt.paymentMethod)}
          </DetailField>
          {receipt.transactionId && (
            <DetailField label="Transaction ID" icon={Hash}>
              {receipt.transactionId}
            </DetailField>
          )}
          {receipt.referenceNumber && (
            <DetailField label="Reference Number" icon={FileText}>
              {receipt.referenceNumber}
            </DetailField>
          )}
          <DetailField label="Receipt Date" icon={Calendar}>
            {format(receipt.receiptDate, 'dd MMM yyyy, hh:mm a')}
          </DetailField>
          <DetailField label="Receipt Issued" icon={CheckCircle}>
            {format(receipt.issuedAt, 'dd MMM yyyy, hh:mm a')} by{' '}
            {receipt.issuedBy ? (
              <Link
                href={employeeFilterHref(
                  routes.finance.receipts.href,
                  receipt.issuedBy,
                  'issuer'
                )}
                className="text-blue-600 hover:text-blue-700 hover:underline dark:text-blue-400 dark:hover:text-blue-300"
              >
                {getEmployeeName(receipt.issuedBy)}
              </Link>
            ) : (
              getEmployeeName(receipt.issuedBy)
            )}
          </DetailField>
          <DetailField label="Receipt Created" icon={FileText}>
            {format(receipt.createdAt, 'dd MMM yyyy, hh:mm a')} by{' '}
            {receipt.createdBy ? (
              <Link
                href={employeeFilterHref(
                  routes.finance.receipts.href,
                  receipt.createdBy,
                  'creator'
                )}
                className="text-blue-600 hover:text-blue-700 hover:underline dark:text-blue-400 dark:hover:text-blue-300"
              >
                {getEmployeeName(receipt.createdBy)}
              </Link>
            ) : (
              getEmployeeName(receipt.createdBy)
            )}
          </DetailField>
          {receipt.createdAt.getTime() !== receipt.updatedAt.getTime() && (
            <DetailField label="Last Updated" icon={Edit}>
              {format(receipt.updatedAt, 'dd MMM yyyy, hh:mm a')}
            </DetailField>
          )}
          {receipt.notes && (
            <DetailField label="Notes" className="col-span-full">
              {receipt.notes}
            </DetailField>
          )}
        </DetailFieldGrid>
      </DetailSummary>

      <StatTileGrid>
        <StatTile
          label="Total Amount"
          icon={DollarSign}
          tone="green"
          value={
            <span className="text-lg sm:text-2xl">
              {receipt.amount === undefined
                ? 'Not recorded'
                : `₹${receipt.amount.toLocaleString('en-IN')}`}
            </span>
          }
        />
        {receipt.taxAmount ? (
          <StatTile
            label={`${receipt.taxType || 'Tax'} (${receipt.taxRate}%)`}
            value={
              <span className="text-lg sm:text-2xl">
                ₹{receipt.taxAmount.toLocaleString('en-IN')}
              </span>
            }
          />
        ) : null}
        {receipt.attachments && receipt.attachments.length > 0 && (
          <StatTile
            label="Attachments"
            icon={Paperclip}
            value={receipt.attachments.length}
            onClick={() => scrollToSection('receipt-attachments')}
          />
        )}
      </StatTileGrid>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-3">
        {receipt.attachments && receipt.attachments.length > 0 && (
          <Card id="receipt-attachments" className="scroll-mt-20 lg:col-span-2">
            <CardHeader>
              <CardTitle>Attachments</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {receipt.attachments.map((attachment, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between rounded-lg border border-zinc-200 p-3 dark:border-zinc-800"
                  >
                    <div className="flex items-center space-x-3">
                      <Paperclip className="h-4 w-4 text-zinc-400" />
                      <span className="text-sm text-zinc-900 dark:text-zinc-100">
                        {attachment.split('/').pop()}
                      </span>
                    </div>
                    <Button
                      aria-label="Download attachment"
                      variant="ghost"
                      size="sm"
                    >
                      <Download className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Related Records */}
        <Card>
          <CardHeader>
            <CardTitle>Related Records</CardTitle>
            <CardDescription>Linked documents</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {receipt.invoiceId && (
              <GatedLink
                config={CONSTRUCTION_INVOICES_ACCESS}
                href={routes.finance.invoices.detail(receipt.invoiceId).href}
                className="block"
              >
                <div className="flex items-center justify-between rounded-lg border border-zinc-200 p-4 transition-colors hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-800/50">
                  <div className="flex items-center space-x-3">
                    <FileText className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                    <div>
                      <p className="text-sm font-medium">Invoice</p>
                      <p className="text-xs text-zinc-600 dark:text-zinc-400">
                        View invoice details
                      </p>
                    </div>
                  </div>
                </div>
              </GatedLink>
            )}
            {receipt.paymentId && (
              <GatedLink
                config={FINANCE_LEDGER_ACCESS}
                href={routes.finance.payments.detail(receipt.paymentId).href}
                className="block"
              >
                <div className="flex items-center justify-between rounded-lg border border-zinc-200 p-4 transition-colors hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-800/50">
                  <div className="flex items-center space-x-3">
                    <DollarSign className="h-5 w-5 text-green-600 dark:text-green-400" />
                    <div>
                      <p className="text-sm font-medium">Payment</p>
                      <p className="text-xs text-zinc-600 dark:text-zinc-400">
                        View payment details
                      </p>
                    </div>
                  </div>
                </div>
              </GatedLink>
            )}
            {receipt.projectId && (
              <Link
                href={
                  routes.projects.allProjects.detail(receipt.projectId).href
                }
                className="block"
              >
                <div className="flex items-center justify-between rounded-lg border border-zinc-200 p-4 transition-colors hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-800/50">
                  <div className="flex items-center space-x-3">
                    <Building className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                    <div>
                      <p className="text-sm font-medium">Project</p>
                      <p className="text-xs text-zinc-600 dark:text-zinc-400">
                        View project details
                      </p>
                    </div>
                  </div>
                </div>
              </Link>
            )}
            {!receipt.invoiceId && !receipt.paymentId && !receipt.projectId && (
              <p className="text-center text-sm text-zinc-600 dark:text-zinc-400">
                No related records
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
