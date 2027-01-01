'use client';

import { StatTile, StatTileGrid } from '@/components/shared/stat-tiles';
import { useExpenses } from '@/hooks/expenses';
import { PageHeader, ActiveFilterChip } from '@/components/common';
import { useEmployeeFilterFromParams } from '@/hooks/use-employee-filter';
import { Button } from '@/components/shadcn/button';
import { DollarSign, CheckCircle, Clock } from 'lucide-react';
import Link from 'next/link';
import { routes } from '@/nav';
import { ExpenseStatus } from '@/types/finance/expense';
import { ExpensesTable } from '@/features/expenses';
import { Can } from '@/components/common/can';
import { EXPENSE_CREATE_ACCESS } from '@/nav/access/roles';
import { formatRupeesShort } from '@/lib/utils/currency';

export default function ExpensesPage() {
  const { data: expenses = [], isLoading, isError } = useExpenses();

  // The three roles this list answers, declared once. The chip is derived from
  // the same map, so it cannot name a person over a list nothing narrowed.
  const { chip, filtered: filteredExpenses } = useEmployeeFilterFromParams({
    rows: expenses,
    roles: {
      submitter: (e) => e.submittedBy,
      approver: (e) => e.approvedBy,
      rejecter: (e) => e.rejectedBy,
    },
  });

  const totalExpenses = expenses.length;
  const paidExpenses = expenses.filter(
    (e) =>
      e.status === ExpenseStatus.paid || e.status === ExpenseStatus.reimbursed
  ).length;
  const pendingExpenses = expenses.filter(
    (e) =>
      e.status === ExpenseStatus.pending || e.status === ExpenseStatus.approved
  ).length;
  const totalAmount = expenses.reduce((sum, e) => sum + e.totalAmount, 0);

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title="Expenses"
        description="Track expenses, manage approvals, and monitor reimbursements"
        actions={
          <Can config={EXPENSE_CREATE_ACCESS}>
            <Button asChild>
              <Link href={routes.finance.expenses.new}>New Expense</Link>
            </Button>
          </Can>
        }
      />

      {/* Statistics Cards */}
      <StatTileGrid>
        <StatTile
          label="Total Expenses"
          value={totalExpenses}
          icon={DollarSign}
          hint="all time"
        />
        <StatTile
          label="Paid / Reimbursed"
          value={paidExpenses}
          icon={CheckCircle}
          tone="green"
          hint="settled"
        />
        <StatTile
          label="Pending / Approved"
          value={pendingExpenses}
          icon={Clock}
          tone="amber"
          hint="awaiting payment"
        />
        <StatTile
          label="Total Value"
          value={formatRupeesShort(totalAmount)}
          icon={DollarSign}
          hint="all expenses"
        />
      </StatTileGrid>

      {chip && <ActiveFilterChip {...chip} />}

      <ExpensesTable
        expenses={filteredExpenses}
        isLoading={isLoading}
        isError={isError}
      />
    </div>
  );
}
