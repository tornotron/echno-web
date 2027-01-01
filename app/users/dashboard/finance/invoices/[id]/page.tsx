'use client';

import { enumLabel } from '@/lib/utils/enum-label';
import { use, useState } from 'react';
import { useVendors } from '@tornotron/echno-core/vendor/hooks';
import { useInvoiceById } from '@/hooks/invoices';
import { Button } from '@/components/shadcn/button';
import { Badge } from '@/components/shadcn/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/shadcn/card';
import { Separator } from '@/components/shadcn/separator';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/shadcn/table';
import {
  FileText,
  Edit,
  Download,
  DollarSign,
  Building,
  Hash,
  CheckCircle,
  AlertCircle,
  Loader2,
  Send,
  UserCheck,
  Wallet,
  BookOpen,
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
import { PageHeader, AccessGate } from '@/components/common';
import Link from 'next/link';
import { routes } from '@/nav';
import { userFilterHref } from '@/hooks/use-employee-filter';
import { format } from 'date-fns';
import {
  ConstructionInvoiceStatus,
  invoiceTypeLabels,
  invoiceStatusLabels,
  getInvoiceStatusColor,
  getInvoiceTypeColor,
} from '@/types/finance/invoice';
import { InvoiceActions } from '@/features/invoices/components/invoice-actions';
import { invoicesService } from '@/services/invoices-service';
import { toast } from '@/lib/styles/toast-styles';
import { userStampLabel } from '@/lib/utils/user-reference';
import {
  CONSTRUCTION_INVOICES_ACCESS,
  FINANCE_EDIT_ACCESS,
} from '@/nav/access/roles';
import { Can } from '@/components/common/can';

interface InvoiceDetailPageProps {
  params: Promise<{
    id: string;
  }>;
}

function scrollToSection(id: string) {
  document.querySelector(`#${id}`)?.scrollIntoView({ behavior: 'smooth' });
}

function formatDate(value?: string): string {
  return value ? format(value, 'dd MMM yyyy') : '—';
}

function formatDateTime(value?: string): string {
  return value ? format(value, 'dd MMM yyyy, HH:mm') : '—';
}

function InvoiceDetailPageContent({ params }: InvoiceDetailPageProps) {
  const resolvedParams = use(params);
  const id = resolvedParams.id;
  const {
    data: vendors = [],
    isPending: isVendorsLoading,
    isError: isVendorsError,
  } = useVendors();
  const {
    data: invoice,
    isPending: isInvoiceLoading,
    isError: isInvoiceError,
  } = useInvoiceById(id);

  const isLoading = isVendorsLoading || isInvoiceLoading;
  const isError = isVendorsError || isInvoiceError;
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

  const getVendorName = (vendorId: number): string => {
    const vendor = vendors.find((v) => v.id === vendorId);
    return vendor?.name || `Vendor #${vendorId}`;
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
          <FileText className="size-6" />
        </EmptyErrorMedia>
        <EmptyHeader>
          <EmptyTitle>Failed to load invoice</EmptyTitle>
          <EmptyDescription>
            An unexpected error occurred. Please try again.
          </EmptyDescription>
        </EmptyHeader>
        <Button asChild>
          <Link href={routes.finance.invoices.href}>Back to Invoices</Link>
        </Button>
      </Empty>
    );
  if (!invoice)
    return (
      <Empty variant="default">
        <EmptyErrorMedia>
          <FileText className="size-6" />
        </EmptyErrorMedia>
        <EmptyHeader>
          <EmptyTitle>Invoice not found</EmptyTitle>
          <EmptyDescription>
            This record may have been deleted or does not exist.
          </EmptyDescription>
        </EmptyHeader>
        <Button asChild>
          <Link href={routes.finance.invoices.href}>Back to Invoices</Link>
        </Button>
      </Empty>
    );

  const handleDownloadPdf = async () => {
    setIsDownloadingPdf(true);
    try {
      const blob = await invoicesService.downloadPdf(invoice.id);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `${invoice.invoiceNumber || 'invoice'}.pdf`;
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Failed to download the invoice PDF. Please try again.');
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const paymentPercentage =
    invoice.totalAmount > 0
      ? (invoice.paidAmount / invoice.totalAmount) * 100
      : 0;

  const hasAuditTrail =
    !!invoice.submittedBy ||
    !!invoice.submittedAt ||
    !!invoice.approvedBy ||
    !!invoice.approvedAt ||
    !!invoice.paymentRecordedBy ||
    !!invoice.journalEntryId ||
    !!invoice.reversalJournalEntryId;

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <PageHeader
        title={invoice.invoiceNumber}
        description={invoice.notes}
        actions={
          <>
            <Badge className={getInvoiceStatusColor(invoice.status)}>
              {invoiceStatusLabels[invoice.status]}
            </Badge>
            <Badge className={getInvoiceTypeColor(invoice.type)}>
              {invoiceTypeLabels[invoice.type]}
            </Badge>
            <InvoiceActions invoice={invoice} variant="buttons" />
            <Button
              variant="outline"
              onClick={handleDownloadPdf}
              disabled={isDownloadingPdf}
            >
              {isDownloadingPdf ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Download className="mr-2 h-4 w-4" />
              )}
              {isDownloadingPdf ? 'Preparing…' : 'Download PDF'}
            </Button>
            <Can config={FINANCE_EDIT_ACCESS}>
              <Button asChild>
                <Link href={routes.finance.invoices.detail(invoice.id).edit}>
                  <Edit className="mr-2 h-4 w-4" />
                  Edit
                </Link>
              </Button>
            </Can>
          </>
        }
      />

      <DetailSummary
        title="Invoice details"
        facts={[
          {
            label: 'Vendor',
            value: invoice.vendorId ? getVendorName(invoice.vendorId) : '',
          },
          { label: 'Invoice date', value: formatDate(invoice.issueDate) },
          { label: 'Due', value: formatDate(invoice.dueDate) },
          {
            label: 'PO',
            value: invoice.purchaseOrderId ? `#${invoice.purchaseOrderId}` : '',
          },
        ]}
      >
        <DetailFieldGrid>
          <DetailField label="Vendor/Payee" icon={Building}>
            {invoice.vendorId ? getVendorName(invoice.vendorId) : '—'}
          </DetailField>
          <DetailField label="Project" icon={FileText}>
            {invoice.projectId ? (
              <Link
                href={
                  routes.projects.allProjects.detail(invoice.projectId).href
                }
                className="text-blue-600 hover:underline dark:text-blue-400"
              >
                View project #{invoice.projectId}
              </Link>
            ) : (
              '—'
            )}
          </DetailField>
          <DetailField label="Invoice Date">
            {formatDate(invoice.issueDate)}
          </DetailField>
          <DetailField label="Due Date">
            {formatDate(invoice.dueDate)}
          </DetailField>
          {invoice.purchaseOrderId && (
            <DetailField label="PO Number">
              PO #{invoice.purchaseOrderId}
            </DetailField>
          )}
          {invoice.paymentTerms && (
            <DetailField label="Payment Terms">
              {invoice.paymentTerms}
            </DetailField>
          )}
          {invoice.gstNumber && (
            <DetailField label="GST/Tax Number" icon={Hash}>
              {invoice.gstNumber}
            </DetailField>
          )}
          {invoice.taxType && (
            <DetailField label="Tax Type">{invoice.taxType}</DetailField>
          )}
          <DetailField label="Discount">
            ₹{invoice.discountAmount.toLocaleString('en-IN')}
          </DetailField>
          <DetailField label="Tax">
            ₹{invoice.taxAmount.toLocaleString('en-IN')}
          </DetailField>
          <DetailField label="Payment Method">
            {invoice.paymentMethod ? enumLabel(invoice.paymentMethod) : '—'}
          </DetailField>
          <DetailField label="Payment Date">
            {formatDate(invoice.paymentDate)}
          </DetailField>
          {invoice.notes && (
            <DetailField label="Notes" className="col-span-full">
              {invoice.notes}
            </DetailField>
          )}
          {invoice.termsAndConditions && (
            <DetailField label="Terms and Conditions" className="col-span-full">
              {invoice.termsAndConditions}
            </DetailField>
          )}
        </DetailFieldGrid>
        <div className="mt-4 border-t pt-4">
          <p className="mb-3 font-semibold">Approval / Audit Trail</p>
          {hasAuditTrail ? (
            <ul className="space-y-4">
              {(invoice.submittedBy || invoice.submittedAt) && (
                <li className="flex items-start space-x-3">
                  <Send className="mt-0.5 h-5 w-5 text-blue-600 dark:text-blue-400" />
                  <div>
                    <p className="text-sm font-medium">Submitted</p>
                    <p className="text-xs text-zinc-600 dark:text-zinc-400">
                      {invoice.submittedBy ? (
                        <Link
                          href={userFilterHref(
                            routes.finance.invoices.href,
                            invoice.submittedBy,
                            'submitter'
                          )}
                          className="font-medium hover:underline"
                        >
                          {userStampLabel(
                            invoice.submittedByName,
                            invoice.submittedBy
                          )}
                        </Link>
                      ) : (
                        userStampLabel(
                          invoice.submittedByName,
                          invoice.submittedBy
                        )
                      )}{' '}
                      on {formatDateTime(invoice.submittedAt)}
                    </p>
                  </div>
                </li>
              )}
              {(invoice.approvedBy || invoice.approvedAt) && (
                <li className="flex items-start space-x-3">
                  <UserCheck className="mt-0.5 h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                  <div>
                    <p className="text-sm font-medium">Approved</p>
                    <p className="text-xs text-zinc-600 dark:text-zinc-400">
                      {invoice.approvedBy ? (
                        <Link
                          href={userFilterHref(
                            routes.finance.invoices.href,
                            invoice.approvedBy,
                            'approver'
                          )}
                          className="font-medium hover:underline"
                        >
                          {userStampLabel(
                            invoice.approvedByName,
                            invoice.approvedBy
                          )}
                        </Link>
                      ) : (
                        userStampLabel(
                          invoice.approvedByName,
                          invoice.approvedBy
                        )
                      )}{' '}
                      on {formatDateTime(invoice.approvedAt)}
                    </p>
                  </div>
                </li>
              )}
              {invoice.paymentRecordedBy && (
                <li className="flex items-start space-x-3">
                  <Wallet className="mt-0.5 h-5 w-5 text-green-600 dark:text-green-400" />
                  <div>
                    <p className="text-sm font-medium">Payment recorded by</p>
                    <p className="text-xs text-zinc-600 dark:text-zinc-400">
                      {invoice.paymentRecordedBy ? (
                        <Link
                          href={userFilterHref(
                            routes.finance.invoices.href,
                            invoice.paymentRecordedBy,
                            'payment-recorder'
                          )}
                          className="font-medium hover:underline"
                        >
                          {userStampLabel(
                            invoice.paymentRecordedByName,
                            invoice.paymentRecordedBy
                          )}
                        </Link>
                      ) : (
                        userStampLabel(
                          invoice.paymentRecordedByName,
                          invoice.paymentRecordedBy
                        )
                      )}
                    </p>
                  </div>
                </li>
              )}
              {invoice.journalEntryId && (
                <li className="flex items-start space-x-3">
                  <BookOpen className="mt-0.5 h-5 w-5 text-zinc-600 dark:text-zinc-400" />
                  <div>
                    <p className="text-sm font-medium">Journal Entry</p>
                    <p className="font-mono text-xs break-all text-zinc-600 dark:text-zinc-400">
                      {invoice.journalEntryId}
                    </p>
                  </div>
                </li>
              )}
              {invoice.reversalJournalEntryId && (
                <li className="flex items-start space-x-3">
                  <BookOpen className="mt-0.5 h-5 w-5 text-red-600 dark:text-red-400" />
                  <div>
                    <p className="text-sm font-medium">
                      Reversal Journal Entry
                    </p>
                    <p className="font-mono text-xs break-all text-zinc-600 dark:text-zinc-400">
                      {invoice.reversalJournalEntryId}
                    </p>
                  </div>
                </li>
              )}
            </ul>
          ) : (
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              No workflow activity yet. This invoice has not been submitted for
              approval.
            </p>
          )}
        </div>
      </DetailSummary>

      <StatTileGrid>
        <StatTile
          label="Total Amount"
          icon={DollarSign}
          value={
            <span className="text-lg sm:text-2xl">
              ₹{invoice.totalAmount.toLocaleString('en-IN')}
            </span>
          }
        />
        <StatTile
          label="Amount Paid"
          icon={CheckCircle}
          tone={invoice.paidAmount > 0 ? 'green' : 'neutral'}
          value={
            <span className="text-lg sm:text-2xl">
              ₹{invoice.paidAmount.toLocaleString('en-IN')}
            </span>
          }
        />
        <StatTile
          label="Balance Due"
          icon={AlertCircle}
          tone={
            invoice.balanceAmount <= 0
              ? 'green'
              : invoice.status === ConstructionInvoiceStatus.OVERDUE
                ? 'red'
                : 'amber'
          }
          value={
            <span className="text-lg sm:text-2xl">
              ₹{invoice.balanceAmount.toLocaleString('en-IN')}
            </span>
          }
          hint={
            invoice.balanceAmount <= 0
              ? 'Fully Paid'
              : invoice.status === ConstructionInvoiceStatus.OVERDUE
                ? 'OVERDUE'
                : 'Outstanding'
          }
        />
        <StatTile
          label="Payment Progress"
          value={`${paymentPercentage.toFixed(0)}%`}
        />
        <StatTile
          label="Line Items"
          icon={FileText}
          value={invoice.lines.length}
          onClick={() => scrollToSection('invoice-line-items')}
        />
      </StatTileGrid>

      {/* Line Items */}
      <Card id="invoice-line-items" className="scroll-mt-20">
        <CardHeader>
          <CardTitle>Line Items</CardTitle>
          <CardDescription>Invoice details and breakdown</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">#</TableHead>
                  <TableHead className="min-w-[250px]">Description</TableHead>
                  <TableHead className="min-w-[140px]">Cost Category</TableHead>
                  <TableHead className="min-w-[100px]">Quantity</TableHead>
                  <TableHead className="min-w-[100px]">Unit</TableHead>
                  <TableHead className="min-w-[120px]">Unit Price</TableHead>
                  <TableHead className="min-w-[100px]">Tax</TableHead>
                  <TableHead className="min-w-[120px]">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoice.lines.map((item, index) => (
                  <TableRow key={item.id || index}>
                    <TableCell className="font-medium">{index + 1}</TableCell>
                    <TableCell className="font-medium">
                      {item.description}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {item.costCategoryName ?? '—'}
                    </TableCell>
                    <TableCell className="text-right">
                      {item.quantity}
                    </TableCell>
                    <TableCell>{item.unit}</TableCell>
                    <TableCell className="text-right">
                      ₹{item.unitPrice.toLocaleString('en-IN')}
                    </TableCell>
                    <TableCell className="text-right">
                      ₹{item.taxAmount.toLocaleString('en-IN')} ({item.taxRate}
                      %)
                    </TableCell>
                    <TableCell className="text-right font-bold text-zinc-900 dark:text-zinc-100">
                      ₹{item.total.toLocaleString('en-IN')}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <div className="mt-4 ml-auto max-w-sm space-y-2 rounded-lg bg-zinc-50 p-4 dark:bg-zinc-800/50">
            <div className="flex justify-between text-sm">
              <span className="text-zinc-600 dark:text-zinc-400">Subtotal</span>
              <span className="font-medium">
                ₹{invoice.subtotal.toLocaleString('en-IN')}
              </span>
            </div>
            {invoice.taxAmount > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-zinc-600 dark:text-zinc-400">Tax</span>
                <span className="font-medium">
                  ₹{invoice.taxAmount.toLocaleString('en-IN')}
                </span>
              </div>
            )}
            {invoice.discountAmount > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-zinc-600 dark:text-zinc-400">
                  Discount
                </span>
                <span className="font-medium text-green-600 dark:text-green-400">
                  -₹{invoice.discountAmount.toLocaleString('en-IN')}
                </span>
              </div>
            )}
            <Separator />
            <div className="flex justify-between">
              <span className="font-semibold">Total Amount</span>
              <span className="font-bold text-blue-600 dark:text-blue-400">
                ₹{invoice.totalAmount.toLocaleString('en-IN')}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function InvoiceDetailPage(
  props: Parameters<typeof InvoiceDetailPageContent>[0]
) {
  return (
    <AccessGate
      config={CONSTRUCTION_INVOICES_ACCESS}
      subject="view construction invoices"
      allowed="roles your organization has given this permission"
      backHref={routes.finance.href}
      backLabel="Back to Finance"
    >
      <InvoiceDetailPageContent {...props} />
    </AccessGate>
  );
}
