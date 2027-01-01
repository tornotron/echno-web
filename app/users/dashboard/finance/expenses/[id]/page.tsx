'use client';

import { enumLabel } from '@/lib/utils/enum-label';
import { use, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useExpenseById, useDeleteExpense } from '@/hooks/expenses';
import { useEmployeeLookup } from '@tornotron/echno-core/employee/hooks';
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
  Edit,
  Download,
  DollarSign,
  Calendar,
  Hash,
  CheckCircle,
  AlertCircle,
  Loader2,
  Trash2,
} from 'lucide-react';
import {
  Empty,
  EmptyErrorMedia,
  EmptyHeader,
  EmptyTitle,
  EmptyDescription,
} from '@/components/shadcn/empty';
import { Alert, AlertDescription, AlertTitle } from '@/components/shadcn/alert';
import { PageHeader } from '@/components/common';
import {
  DetailField,
  DetailFieldGrid,
  DetailSummary,
} from '@/components/shared/detail-summary';
import { StatTile, StatTileGrid } from '@/components/shared/stat-tiles';
import Link from 'next/link';
import { routes } from '@/nav';
import { employeeFilterHref } from '@/hooks/use-employee-filter';
import { format } from 'date-fns';
import {
  ExpenseType,
  ExpenseStatus,
  expenseTypeLabels,
  expenseStatusLabels,
  expenseCategoryLabels,
} from '@/types/finance/expense';
import { Can } from '@/components/common/can';
import { EXPENSE_EDIT_ACCESS } from '@/nav/access/roles';

const getStatusColor = (status: ExpenseStatus) => {
  switch (status) {
    case ExpenseStatus.paid:
    case ExpenseStatus.reimbursed: {
      return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400';
    }
    case ExpenseStatus.approved: {
      return 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400';
    }
    case ExpenseStatus.pending: {
      return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400';
    }
    case ExpenseStatus.draft: {
      return 'bg-zinc-100 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-400';
    }
    case ExpenseStatus.rejected: {
      return 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400';
    }
    case ExpenseStatus.cancelled: {
      return 'bg-zinc-100 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-400';
    }
    default: {
      return 'bg-zinc-100 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-400';
    }
  }
};

const getTypeColor = (type: ExpenseType) => {
  switch (type) {
    case ExpenseType.direct: {
      return 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400';
    }
    case ExpenseType.indirect: {
      return 'bg-purple-100 text-purple-800 dark:bg-purple-900/20 dark:text-purple-400';
    }
    case ExpenseType.capital: {
      return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400';
    }
    case ExpenseType.operational: {
      return 'bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-400';
    }
    default: {
      return 'bg-zinc-100 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-400';
    }
  }
};

interface ExpenseDetailPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default function ExpenseDetailPage({ params }: ExpenseDetailPageProps) {
  const resolvedParams = use(params);
  const id = Number.parseInt(resolvedParams.id);
  const router = useRouter();
  const { data: expense, isLoading, isError } = useExpenseById(id);
  const { data: employees = [] } = useEmployeeLookup();
  const deleteExpense = useDeleteExpense();
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  async function handleDelete() {
    try {
      await deleteExpense.mutateAsync(id);
      toast.success('Expense deleted');
      setConfirmDeleteOpen(false);
      router.push(routes.finance.expenses.href);
    } catch (error) {
      toast.error('Failed to delete expense', {
        description: getErrorMessage(error),
      });
    }
  }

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
          <DollarSign className="size-6" />
        </EmptyErrorMedia>
        <EmptyHeader>
          <EmptyTitle>Failed to load expense</EmptyTitle>
          <EmptyDescription>
            An unexpected error occurred. Please try again.
          </EmptyDescription>
        </EmptyHeader>
        <Button asChild>
          <Link href={routes.finance.expenses.href}>Back to Expenses</Link>
        </Button>
      </Empty>
    );
  if (!expense)
    return (
      <Empty variant="default">
        <EmptyErrorMedia>
          <DollarSign className="size-6" />
        </EmptyErrorMedia>
        <EmptyHeader>
          <EmptyTitle>Expense not found</EmptyTitle>
          <EmptyDescription>
            This record may have been deleted or does not exist.
          </EmptyDescription>
        </EmptyHeader>
        <Button asChild>
          <Link href={routes.finance.expenses.href}>Back to Expenses</Link>
        </Button>
      </Empty>
    );

  const submittedByEmployee = employees.find(
    (e) => e.id === expense.submittedBy
  );
  const approvedByEmployee = employees.find((e) => e.id === expense.approvedBy);
  const rejectedByEmployee = employees.find((e) => e.id === expense.rejectedBy);

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title={expense.expenseNumber}
        description={expense.description}
        actions={
          <>
            <Badge className={getStatusColor(expense.status)}>
              {expenseStatusLabels[expense.status]}
            </Badge>
            <Badge className={getTypeColor(expense.type)}>
              {expenseTypeLabels[expense.type]}
            </Badge>
            <Button variant="outline" disabled>
              <Download className="mr-2 h-4 w-4" />
              Download PDF
            </Button>
            <Can config={EXPENSE_EDIT_ACCESS}>
              <Button asChild>
                <Link href={routes.finance.expenses.detail(expense.id).edit}>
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
            <AlertDialogTitle>Delete this expense?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes {expense.expenseNumber}. This action
              cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteExpense.isPending}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                handleDelete();
              }}
              disabled={deleteExpense.isPending}
              className="bg-red-600 text-white hover:bg-red-700"
            >
              {deleteExpense.isPending ? 'Deleting...' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <DetailSummary
        title="Expense details"
        facts={[
          {
            label: 'Category',
            value: expenseCategoryLabels[expense.category],
          },
          {
            label: 'Date',
            value: format(new Date(expense.expenseDate), 'dd MMM yyyy'),
          },
          {
            label: 'Submitted by',
            value:
              submittedByEmployee?.name || `Employee #${expense.submittedBy}`,
          },
          { label: 'Bill', value: expense.billNumber },
        ]}
      >
        <DetailFieldGrid>
          <DetailField label="Category" icon={DollarSign}>
            {expenseCategoryLabels[expense.category]}
          </DetailField>
          <DetailField label="Expense Date" icon={Calendar}>
            {format(new Date(expense.expenseDate), 'dd MMM yyyy')}
          </DetailField>
          <DetailField label="Payment Method" icon={Hash}>
            {expense.paymentMethod
              ? enumLabel(expense.paymentMethod)
              : 'Not specified'}
          </DetailField>
          {expense.billNumber && (
            <DetailField label="Bill Number" icon={Hash}>
              {expense.billNumber}
            </DetailField>
          )}
          <DetailField label="Submitted" icon={DollarSign}>
            {format(new Date(expense.submittedAt), 'dd MMM yyyy, hh:mm a')} by{' '}
            <Link
              href={employeeFilterHref(
                routes.finance.expenses.href,
                expense.submittedBy,
                'submitter'
              )}
              className="text-blue-600 hover:text-blue-700 hover:underline dark:text-blue-400 dark:hover:text-blue-300"
            >
              {submittedByEmployee?.name || `Employee #${expense.submittedBy}`}
            </Link>
          </DetailField>
          {expense.approvedBy && (
            <DetailField label="Approved" icon={CheckCircle}>
              {expense.approvedAt
                ? format(new Date(expense.approvedAt), 'dd MMM yyyy, hh:mm a')
                : 'N/A'}{' '}
              by{' '}
              <Link
                href={employeeFilterHref(
                  routes.finance.expenses.href,
                  expense.approvedBy,
                  'approver'
                )}
                className="text-blue-600 hover:text-blue-700 hover:underline dark:text-blue-400 dark:hover:text-blue-300"
              >
                {approvedByEmployee?.name || `Employee #${expense.approvedBy}`}
              </Link>
            </DetailField>
          )}
          {expense.rejectedBy && (
            <DetailField label="Rejected by" icon={AlertCircle}>
              <Link
                href={employeeFilterHref(
                  routes.finance.expenses.href,
                  expense.rejectedBy,
                  'rejecter'
                )}
                className="text-blue-600 hover:text-blue-700 hover:underline dark:text-blue-400 dark:hover:text-blue-300"
              >
                {rejectedByEmployee?.name || `Employee #${expense.rejectedBy}`}
              </Link>
            </DetailField>
          )}
          <DetailField label="Created" icon={Calendar}>
            {format(new Date(expense.createdAt), 'dd MMM yyyy, hh:mm a')}
          </DetailField>
          {expense.createdAt.getTime() !== expense.updatedAt.getTime() && (
            <DetailField label="Last Updated" icon={Calendar}>
              {format(new Date(expense.updatedAt), 'dd MMM yyyy, hh:mm a')}
            </DetailField>
          )}
          {expense.notes && (
            <DetailField label="Notes" className="col-span-full">
              {expense.notes}
            </DetailField>
          )}
        </DetailFieldGrid>
      </DetailSummary>

      <StatTileGrid>
        <StatTile
          label="Total amount"
          icon={DollarSign}
          value={
            <span className="text-lg sm:text-2xl">
              ₹{expense.totalAmount.toLocaleString('en-IN')}
            </span>
          }
        />
        <StatTile
          label="Amount"
          value={
            <span className="text-lg sm:text-2xl">
              ₹{expense.amount.toLocaleString('en-IN')}
            </span>
          }
        />
        {expense.taxAmount !== undefined && expense.taxAmount > 0 && (
          <StatTile
            label={`Tax (${expense.taxRate}%)`}
            value={
              <span className="text-lg sm:text-2xl">
                ₹{expense.taxAmount.toLocaleString('en-IN')}
              </span>
            }
          />
        )}
        {(expense.paymentStatus === 'unpaid' ||
          expense.paymentStatus === 'partially_paid') && (
          <StatTile
            label="Outstanding Balance"
            icon={AlertCircle}
            tone="amber"
            value={
              <span className="text-lg sm:text-2xl">
                ₹{expense.balanceAmount.toLocaleString('en-IN')}
              </span>
            }
            hint="Pending payment"
          />
        )}
        {(expense.paymentStatus === 'paid' ||
          expense.paymentStatus === 'reimbursed') && (
          <StatTile
            label="Payment status"
            icon={CheckCircle}
            tone="green"
            value={
              expense.paymentStatus === 'reimbursed'
                ? 'Reimbursed'
                : 'Fully Paid'
            }
            hint="This expense has been fully settled"
          />
        )}
      </StatTileGrid>

      {expense.rejectedBy && expense.rejectionReason && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Rejected</AlertTitle>
          <AlertDescription>Reason: {expense.rejectionReason}</AlertDescription>
        </Alert>
      )}
    </div>
  );
}
