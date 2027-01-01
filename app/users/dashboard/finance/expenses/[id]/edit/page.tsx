'use client';

import { use, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getErrorMessage } from '@tornotron/echno-core';
import { routes } from '@/nav';
import { useExpenseById, useUpdateExpense } from '@/hooks/expenses';
import { Button } from '@/components/shadcn/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/shadcn/card';
import { Input } from '@/components/shadcn/input';
import { DatePicker } from '@/components/shadcn/date-picker';
import { fromIsoDate } from '@/lib/utils/picker-utils';
import { currencySymbol } from '@/lib/utils/currency';
import { Label } from '@/components/shadcn/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/shadcn/select';
import { Textarea } from '@/components/shadcn/textarea';
import { Separator } from '@/components/shadcn/separator';
import { Save, X, DollarSign, Loader2 } from 'lucide-react';
import { PageHeader } from '@/components/common';
import {
  Empty,
  EmptyErrorMedia,
  EmptyHeader,
  EmptyTitle,
  EmptyDescription,
} from '@/components/shadcn/empty';
import Link from 'next/link';
import { toast } from '@/lib/styles/toast-styles';
import {
  ExpenseType,
  ExpenseStatus,
  ExpenseCategory,
  Expense,
} from '@/types/finance/expense';
import { AccessGate } from '@/components/common/access-gate';
import { EXPENSE_EDIT_ACCESS } from '@/nav/access/roles';

const expenseTypeOptions = Object.entries(ExpenseType).map(([key]) => ({
  value: key,
  label: key.charAt(0).toUpperCase() + key.slice(1),
}));

const expenseStatusOptions = Object.entries(ExpenseStatus).map(([key]) => ({
  value: key,
  label: key.charAt(0).toUpperCase() + key.slice(1),
}));

const expenseCategoryOptions = Object.entries(ExpenseCategory).map(([key]) => ({
  value: key,
  label: key.charAt(0).toUpperCase() + key.slice(1).replaceAll('_', ' '),
}));

const getDateString = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

interface EditExpensePageProps {
  params: Promise<{ id: string }>;
}

function EditExpensePageContent({ params }: EditExpensePageProps) {
  const resolvedParams = use(params);
  const id = Number.parseInt(resolvedParams.id);
  const { data: expense, isLoading, isError } = useExpenseById(id);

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

  return <ExpenseEditForm initialData={expense} expenseId={id} />;
}

interface ExpenseEditFormProps {
  initialData: Expense;
  expenseId: number;
}

function ExpenseEditForm({ initialData, expenseId }: ExpenseEditFormProps) {
  const router = useRouter();
  const updateExpense = useUpdateExpense();
  const [formData, setFormData] = useState<Partial<Expense>>(() => ({
    ...initialData,
  }));
  const [errors, setErrors] = useState<Record<string, string>>({});

  function clearError(field: string) {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  const handleInputChange = (field: string, value: never) => {
    clearError(field);
    let newData: Partial<Expense> = { ...formData, [field]: value };

    // Recalculate totals if amount or tax rate changes
    if (field === 'amount' || field === 'taxRate') {
      const amount =
        field === 'amount'
          ? (value as unknown as number)
          : formData.amount || 0;
      const taxRate =
        field === 'taxRate'
          ? (value as unknown as number)
          : formData.taxRate || 0;

      const taxAmount = (amount * taxRate) / 100;
      const totalAmount = amount + taxAmount;
      const balanceAmount = totalAmount - (formData.paidAmount || 0);

      newData = {
        ...newData,
        taxAmount: Math.round(taxAmount * 100) / 100,
        totalAmount: Math.round(totalAmount * 100) / 100,
        balanceAmount: Math.round(balanceAmount * 100) / 100,
      };
    }

    setFormData(newData);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: Record<string, string> = {};
    if (!formData.description?.trim())
      newErrors.description = 'Description is required';
    if (!formData.amount || formData.amount <= 0)
      newErrors.amount = 'Amount must be greater than 0';
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      toast.error('Please fix the errors in the form');
      return;
    }
    try {
      await updateExpense.mutateAsync({ id: expenseId, data: formData });
      toast.success('Expense updated successfully');
      router.push(routes.finance.expenses.detail(expenseId).href);
    } catch (error) {
      toast.error('Failed to update expense', {
        description: getErrorMessage(error),
      });
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title="Edit Expense"
        description="Update expense details and payment information"
      />

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Information */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Basic Information</CardTitle>
            <CardDescription>
              Update the basic details of the expense
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="expenseNumber">Expense Number</Label>
                <Input
                  id="expenseNumber"
                  value={formData.expenseNumber || ''}
                  disabled
                  className="bg-zinc-100 dark:bg-zinc-900"
                />
                <p className="text-xs text-zinc-500">
                  Expense number cannot be changed
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="expenseDate">Expense Date</Label>
                <DatePicker
                  clearable={false}
                  id="expenseDate"
                  value={getDateString(formData.expenseDate || new Date())}
                  onChange={(next) =>
                    handleInputChange('expenseDate', fromIsoDate(next) as never)
                  }
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="type">Type</Label>
                <Select
                  value={formData.type || ExpenseType.direct}
                  onValueChange={(value) =>
                    handleInputChange('type', value as never)
                  }
                >
                  <SelectTrigger id="type" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {expenseTypeOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="category">Category</Label>
                <Select
                  value={formData.category || ExpenseCategory.materials}
                  onValueChange={(value) =>
                    handleInputChange('category', value as never)
                  }
                >
                  <SelectTrigger id="category" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {expenseCategoryOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="status">Status</Label>
                <Select
                  value={formData.status || ExpenseStatus.draft}
                  onValueChange={(value) =>
                    handleInputChange('status', value as never)
                  }
                >
                  <SelectTrigger id="status" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {expenseStatusOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description || ''}
                onChange={(e) =>
                  handleInputChange('description', e.target.value as never)
                }
                className={`min-h-24 ${errors.description ? 'border-red-500' : ''}`}
              />
              {errors.description && (
                <p className="text-sm text-red-500">{errors.description}</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Amount & Tax */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Amount & Tax</CardTitle>
            <CardDescription>
              Update the amount and applicable tax details
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="amount">Amount (₹)</Label>
                <Input
                  id="amount"
                  type="number"
                  prefix={currencySymbol(formData.currency)}
                  value={formData.amount || 0}
                  onChange={(e) =>
                    handleInputChange('amount', Number(e.target.value) as never)
                  }
                  className={errors.amount ? 'border-red-500' : ''}
                />
                {errors.amount && (
                  <p className="text-sm text-red-500">{errors.amount}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="taxRate">Tax Rate (%)</Label>
                <Input
                  id="taxRate"
                  type="number"
                  suffix="%"
                  step="0.01"
                  value={formData.taxRate || 0}
                  onChange={(e) =>
                    handleInputChange(
                      'taxRate',
                      Number(e.target.value) as never
                    )
                  }
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="currency">Currency</Label>
                <Select
                  value={formData.currency || 'INR'}
                  onValueChange={(value) =>
                    handleInputChange('currency', value as never)
                  }
                >
                  <SelectTrigger id="currency" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="INR">INR (₹)</SelectItem>
                    <SelectItem value="USD">USD ($)</SelectItem>
                    <SelectItem value="EUR">EUR (€)</SelectItem>
                    <SelectItem value="GBP">GBP (£)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Separator />

            {/* Summary */}
            <div className="grid grid-cols-1 gap-4 rounded-lg border border-zinc-200 bg-zinc-50 p-4 md:grid-cols-3 dark:border-zinc-800 dark:bg-zinc-900/50">
              <div>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                  Subtotal
                </p>
                <p className="mt-1 text-xl font-bold">
                  ₹{(formData.amount || 0).toLocaleString('en-IN')}
                </p>
              </div>
              <div>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">Tax</p>
                <p className="mt-1 text-xl font-bold text-orange-600 dark:text-orange-400">
                  ₹{(formData.taxAmount || 0).toLocaleString('en-IN')}
                </p>
              </div>
              <div>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                  Total
                </p>
                <p className="mt-1 text-xl font-bold text-blue-600 dark:text-blue-400">
                  ₹{(formData.totalAmount || 0).toLocaleString('en-IN')}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Payment Information */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Payment Information</CardTitle>
            <CardDescription>Track payment status and details</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="paymentMethod">Payment Method</Label>
                <Select
                  value={formData.paymentMethod || ''}
                  onValueChange={(value) =>
                    handleInputChange('paymentMethod', value as never)
                  }
                >
                  <SelectTrigger id="paymentMethod" className="w-full">
                    <SelectValue placeholder="Select payment method" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Cash">Cash</SelectItem>
                    <SelectItem value="Check">Check</SelectItem>
                    <SelectItem value="Bank Transfer">Bank Transfer</SelectItem>
                    <SelectItem value="Credit Card">Credit Card</SelectItem>
                    <SelectItem value="Debit Card">Debit Card</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="paymentStatus">Payment Status</Label>
                <Select
                  value={formData.paymentStatus || 'unpaid'}
                  onValueChange={(value) =>
                    handleInputChange('paymentStatus', value as never)
                  }
                >
                  <SelectTrigger id="paymentStatus" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="unpaid">Unpaid</SelectItem>
                    <SelectItem value="partially_paid">
                      Partially Paid
                    </SelectItem>
                    <SelectItem value="paid">Paid</SelectItem>
                    <SelectItem value="reimbursed">Reimbursed</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="paidAmount">Paid Amount (₹)</Label>
                <Input
                  id="paidAmount"
                  type="number"
                  prefix={currencySymbol(formData.currency)}
                  value={formData.paidAmount || 0}
                  onChange={(e) =>
                    handleInputChange(
                      'paidAmount',
                      Number(e.target.value) as never
                    )
                  }
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="billNumber">Bill Number (Optional)</Label>
                <Input
                  id="billNumber"
                  value={formData.billNumber || ''}
                  onChange={(e) =>
                    handleInputChange('billNumber', e.target.value as never)
                  }
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Additional Details */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Notes</CardTitle>
            <CardDescription>
              Add any additional notes or information
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="notes">Notes</Label>
              <Textarea
                id="notes"
                value={formData.notes || ''}
                onChange={(e) =>
                  handleInputChange('notes', e.target.value as never)
                }
                className="min-h-20"
              />
            </div>
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="flex gap-3">
          <Button
            type="submit"
            className="gap-2"
            disabled={updateExpense.isPending}
          >
            <Save className="h-4 w-4" />
            {updateExpense.isPending ? 'Saving...' : 'Update Expense'}
          </Button>
          <Button variant="outline" asChild>
            <Link href={routes.finance.expenses.detail(expenseId).href}>
              <X className="mr-2 h-4 w-4" />
              Cancel
            </Link>
          </Button>
        </div>
      </form>
    </div>
  );
}

export default function EditExpensePage(
  props: React.ComponentProps<typeof EditExpensePageContent>
) {
  return (
    <AccessGate
      config={EXPENSE_EDIT_ACCESS}
      subject="edit expenses"
      allowed="roles your organization has given this permission"
      backHref={routes.finance.href}
      backLabel="Back to Finance"
    >
      <EditExpensePageContent {...props} />
    </AccessGate>
  );
}
