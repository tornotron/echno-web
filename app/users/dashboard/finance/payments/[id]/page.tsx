'use client';

import { use } from 'react';
import { usePaymentById } from '@/hooks/payments';
import { Button } from '@/components/shadcn/button';
import { Badge } from '@/components/shadcn/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/shadcn/card';
import {
  CreditCard,
  Edit,
  Download,
  Calendar,
  Building,
  FileText,
  Hash,
  User,
  Briefcase,
  Loader2,
} from 'lucide-react';
import {
  Empty,
  EmptyErrorMedia,
  EmptyHeader,
  EmptyTitle,
  EmptyDescription,
} from '@/components/shadcn/empty';
import { PageHeader } from '@/components/common';
import Link from 'next/link';
import { routes } from '@/nav';
import {
  DetailField,
  DetailFieldGrid,
  DetailSummary,
} from '@/components/shared/detail-summary';
import { StatTile, StatTileGrid } from '@/components/shared/stat-tiles';
import { useEmployeeLookup } from '@tornotron/echno-core/employee/hooks';
import { employeeReferenceLabel } from '@/lib/utils/user-reference';
import { employeeFilterHref } from '@/hooks/use-employee-filter';
import {
  canEditPayment,
  editRefusalReason,
} from '@/lib/utils/payment-lifecycle';
import {
  PaymentAttribution,
  PaymentLifecycleActions,
} from '@/features/payments';
import { format } from 'date-fns';
import {
  paymentTypeLabels,
  paymentStatusLabels,
  paymentMethodLabels,
  getPaymentStatusColor,
  getPaymentTypeColor,
} from '@/types/finance/payment';
import { AccessGate } from '@/components/common/access-gate';
import {
  FINANCE_LEDGER_ACCESS,
  FINANCE_EDIT_ACCESS,
  CONSTRUCTION_INVOICES_ACCESS,
} from '@/nav/access/roles';
import { Can, GatedLink } from '@/components/common/can';
import { ReversiblePaymentType } from '@tornotron/echno-core/payment-reversals/types';
import { RequestPaymentReversalButton } from '@/components/shared/payment-reversals';

interface PaymentDetailPageProps {
  params: Promise<{
    id: string;
  }>;
}

function PaymentDetailPageContent({ params }: PaymentDetailPageProps) {
  const resolvedParams = use(params);
  const id = resolvedParams.id;
  const { data: payment, isLoading, isError } = usePaymentById(id);
  const { data: employees = [] } = useEmployeeLookup();
  const payeeEmployee = employees.find((e) => e.id === payment?.employeeId);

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
          <CreditCard className="size-6" />
        </EmptyErrorMedia>
        <EmptyHeader>
          <EmptyTitle>Failed to load payment</EmptyTitle>
          <EmptyDescription>
            An unexpected error occurred. Please try again.
          </EmptyDescription>
        </EmptyHeader>
        <Button asChild>
          <Link href={routes.finance.payments.href}>Back to Payments</Link>
        </Button>
      </Empty>
    );
  if (!payment)
    return (
      <Empty variant="default">
        <EmptyErrorMedia>
          <CreditCard className="size-6" />
        </EmptyErrorMedia>
        <EmptyHeader>
          <EmptyTitle>Payment not found</EmptyTitle>
          <EmptyDescription>
            This record may have been deleted or does not exist.
          </EmptyDescription>
        </EmptyHeader>
        <Button asChild>
          <Link href={routes.finance.payments.href}>Back to Payments</Link>
        </Button>
      </Empty>
    );

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title={payment.paymentNumber}
        description={payment.description}
        actions={
          <>
            <Badge className={getPaymentStatusColor(payment.status)}>
              {paymentStatusLabels[payment.status]}
            </Badge>
            <Badge className={getPaymentTypeColor(payment.type)}>
              {paymentTypeLabels[payment.type]}
            </Badge>
            <Button variant="outline">
              <Download className="mr-2 h-4 w-4" />
              Download PDF
            </Button>
            <PaymentLifecycleActions paymentId={payment.id} payment={payment} />
            <RequestPaymentReversalButton
              paymentType={ReversiblePaymentType.constructionPayment}
              paymentId={payment.id}
              status={payment.status}
              paymentLabel={`construction payment ${payment.paymentNumber}`}
            />
            {/*
              Edit is withdrawn rather than left to fail. echno-backend#636
              refuses the PUT on a verified voucher and on a cancelled one, so
              offering it here would load the form, take everything the user
              typed, and lose it on the save. The reason is said in its place,
              below the header, because a button that quietly disappears is its
              own kind of confusing.
            */}
            {canEditPayment(payment) && (
              <Can config={FINANCE_EDIT_ACCESS}>
                <Button asChild>
                  <Link href={routes.finance.payments.detail(payment.id).edit}>
                    <Edit className="mr-2 h-4 w-4" />
                    Edit
                  </Link>
                </Button>
              </Can>
            )}
          </>
        }
      />

      {!canEditPayment(payment) && (
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          {editRefusalReason(payment)}
        </p>
      )}

      <DetailSummary
        title="Transaction details"
        facts={[
          { label: 'Method', value: paymentMethodLabels[payment.method] },
          {
            label: 'Date',
            value: payment.paymentDate
              ? format(payment.paymentDate, 'dd MMM yyyy')
              : '',
          },
          { label: 'Reference', value: payment.referenceNumber },
          { label: 'Transaction', value: payment.transactionId },
        ]}
      >
        <DetailFieldGrid>
          <DetailField label="Payment Method" icon={CreditCard}>
            {paymentMethodLabels[payment.method]}
          </DetailField>
          {payment.transactionId && (
            <DetailField label="Transaction ID" icon={Hash}>
              {payment.transactionId}
            </DetailField>
          )}
          {payment.referenceNumber && (
            <DetailField label="Reference Number" icon={FileText}>
              {payment.referenceNumber}
            </DetailField>
          )}
          <DetailField label="Payment Date" icon={Calendar}>
            {payment.paymentDate
              ? format(payment.paymentDate, 'dd MMM yyyy, hh:mm a')
              : '—'}
          </DetailField>
          {payment.bankName && (
            <DetailField label="Bank Name" icon={Building}>
              {payment.bankName}
            </DetailField>
          )}
          {payment.accountNumber && (
            <DetailField label="Account Number" icon={Hash}>
              {payment.accountNumber}
            </DetailField>
          )}
          {payment.ifscCode && (
            <DetailField label="IFSC Code" icon={FileText}>
              {payment.ifscCode}
            </DetailField>
          )}
          {payment.notes && (
            <DetailField label="Notes" className="col-span-full">
              {payment.notes}
            </DetailField>
          )}
        </DetailFieldGrid>
      </DetailSummary>

      <StatTileGrid>
        <StatTile
          label="Payment Amount"
          icon={CreditCard}
          value={
            <span className="text-lg sm:text-2xl">
              ₹{payment.amount.toLocaleString('en-IN')}
            </span>
          }
          hint={payment.currency}
        />
      </StatTileGrid>

      <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-2 lg:grid-cols-3">
        {/* Related Records */}
        <Card>
          <CardHeader>
            <CardTitle>Related Records</CardTitle>
            <CardDescription>Linked documents</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {payment.invoiceId && (
              <GatedLink
                config={CONSTRUCTION_INVOICES_ACCESS}
                href={routes.finance.invoices.detail(payment.invoiceId).href}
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
            {payment.projectId && (
              <Link
                href={
                  routes.projects.allProjects.detail(payment.projectId).href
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
            {payment.vendorId && (
              <div className="flex items-center justify-between rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
                <div className="flex items-center space-x-3">
                  <Briefcase className="h-5 w-5 text-orange-600 dark:text-orange-400" />
                  <div>
                    <p className="text-sm font-medium">Vendor</p>
                    <p className="text-xs text-zinc-600 dark:text-zinc-400">
                      Vendor ID: {payment.vendorId}
                    </p>
                  </div>
                </div>
              </div>
            )}
            {payment.employeeId && (
              <div className="flex items-center justify-between rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
                <div className="flex items-center space-x-3">
                  <User className="h-5 w-5 text-green-600 dark:text-green-400" />
                  <div>
                    <p className="text-sm font-medium">Employee</p>
                    {/*
                        The payee, and an `employeeFilterHref` rather than a
                        `userFilterHref`: this id is set from the creation
                        payload beside vendorId, subContractId and labourId and
                        selected by payeeType, so it names a row in the employee
                        table. `verifiedBy` two cards along is a session-stamped
                        user id and links the other way, which makes this the
                        screen most likely to acquire the wrong helper by copy.
                        The link waited on echno-backend#638: the register it
                        opens was a page of twenty and could not answer "paid to
                        X". It now takes `employeeId` and narrows on the server.
                      */}
                    <Link
                      href={employeeFilterHref(
                        routes.finance.payments.href,
                        payment.employeeId,
                        'payee'
                      )}
                      className="text-xs text-blue-600 hover:underline dark:text-blue-400"
                    >
                      {payeeEmployee?.name ??
                        employeeReferenceLabel(payment.employeeId)}
                    </Link>
                  </div>
                </div>
              </div>
            )}
            {!payment.invoiceId &&
              !payment.projectId &&
              !payment.vendorId &&
              !payment.employeeId && (
                <p className="text-center text-sm text-zinc-600 dark:text-zinc-400">
                  No related records
                </p>
              )}
          </CardContent>
        </Card>

        <PaymentAttribution payment={payment} />
      </div>
    </div>
  );
}

export default function PaymentDetailPage(
  props: React.ComponentProps<typeof PaymentDetailPageContent>
) {
  return (
    <AccessGate
      config={FINANCE_LEDGER_ACCESS}
      subject="view payments"
      allowed="roles your organization has given this permission"
      backHref={routes.finance.href}
      backLabel="Back to Finance"
    >
      <PaymentDetailPageContent {...props} />
    </AccessGate>
  );
}
