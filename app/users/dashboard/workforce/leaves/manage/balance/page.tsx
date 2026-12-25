'use client';

import { useState } from 'react';
import {
  Download,
  Calendar,
  TrendingUp,
  TrendingDown,
  Clock,
} from 'lucide-react';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/shadcn/tabs';
import { Button } from '@/components/shadcn/button';
import { useTransactionHistory } from '@tornotron/echno-core/leave/hooks';
import { useEmployeeBalanceSummaryWithQuota } from '@/hooks/leave/use-balances-with-quota';
import { Card } from '@/components/shadcn/card';
import { OrgGuard, PageHeader } from '@/components/common';
import { BalancesTabContent } from '@/features/leave/components/balances-tab-content';
import { TransactionsTabContent } from '@/features/leave/components/transactions-tab-content';
import { useCurrentUserEmployee } from '@tornotron/echno-core/employee/hooks';
import { format } from 'date-fns';
import { downloadCsv } from '@/lib/utils/csv-utils';
import {
  floorToHalfDay,
  formatDayCount,
  ledgerDayChange,
} from '@/features/leave/lib/leave-days';
import { leaveEntitlement } from '@/features/leave/lib/leave-balance-figures';

export default function BalanceDetailsPage() {
  const { data: employee, isLoading: employeeLoading } =
    useCurrentUserEmployee();
  const employeeId = employee?.id || 0;

  const currentYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState(currentYear.toString());
  const [activeTab, setActiveTab] = useState('balances');

  const { data: balanceSummary, isLoading: balanceLoading } =
    useEmployeeBalanceSummaryWithQuota(
      employeeId,
      Number.parseInt(selectedYear)
    );
  const { data: transactions, isLoading: transactionsLoading } =
    useTransactionHistory(employeeId);

  const years = [currentYear, currentYear - 1, currentYear - 2].map((y) =>
    y.toString()
  );

  // Summed from the rounded rows, so each total matches the table under it.
  const sumOfRows = (field: 'availableBalance' | 'used' | 'pending') =>
    balanceSummary?.balances?.reduce(
      (sum, b) => sum + floorToHalfDay(b[field] ?? 0),
      0
    ) || 0;
  const totalAvailable = sumOfRows('availableBalance');
  const totalUsed = sumOfRows('used');
  const totalPending = sumOfRows('pending');
  // The year's entitlement across every policy. openingBalance already holds the
  // carried-forward days, so the old sum counted them twice and added days earned
  // so far to days granted for the year.
  const totalAllocated =
    balanceSummary?.balances?.reduce(
      (sum, b) => sum + floorToHalfDay(leaveEntitlement(b)),
      0
    ) || 0;

  const handleExport = () => {
    if (activeTab === 'balances') {
      const balances = balanceSummary?.balances ?? [];
      const header = [
        'Leave Type',
        'Annual Quota',
        'Accrued',
        'Carry Forward',
        'Total Entitlement',
        'Used',
        'Pending',
        'Available',
      ];
      const rows = balances.map((b) => [
        b.leaveTypeName ?? '',
        formatDayCount(b.annualQuota),
        formatDayCount(b.accrued),
        formatDayCount(b.carryForwardFromPrevious),
        formatDayCount(leaveEntitlement(b)),
        formatDayCount(b.used),
        formatDayCount(b.pending),
        formatDayCount(b.availableBalance),
      ]);
      downloadCsv(`leave-balances-${selectedYear}.csv`, [header, ...rows]);
    } else {
      const txns = transactions ?? [];
      const header = [
        'Date',
        'Leave Type',
        'Transaction Type',
        'Amount',
        'Balance After',
        'Description',
      ];
      const rows = txns.map((tx) => [
        format(new Date(tx.transactionDate), 'yyyy-MM-dd'),
        tx.leaveTypeName ?? '',
        tx.transactionType.replaceAll('_', ' '),
        (ledgerDayChange(tx) > 0 ? '+' : '') + ledgerDayChange(tx),
        formatDayCount(tx.balanceAfter),
        tx.reason ?? '',
      ]);
      downloadCsv(`leave-transactions-${selectedYear}.csv`, [header, ...rows]);
    }
  };

  return (
    <OrgGuard
      isLoading={employeeLoading}
      error={null}
      organizationId={employee?.organizationId}
    >
      <div className="space-y-4">
        <PageHeader
          title="Leave Balance"
          description="View your leave balances and transaction history"
        />

        <Card className="gap-0 p-6">
          <div className="sm:divide-border grid grid-cols-2 gap-6 sm:grid-cols-4 sm:gap-0 sm:divide-x">
            <div className="flex flex-col gap-1 sm:pr-6">
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Total Entitlement
              </p>
              <div className="flex items-center justify-between">
                <p className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
                  {formatDayCount(totalAllocated)}
                </p>
                <div className="flex size-8 items-center justify-center rounded-lg bg-blue-50 dark:bg-blue-950/30">
                  <Calendar className="size-4 text-blue-600 dark:text-blue-400" />
                </div>
              </div>
            </div>
            <div className="flex flex-col gap-1 sm:px-6">
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Available
              </p>
              <div className="flex items-center justify-between">
                <p className="text-2xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400">
                  {formatDayCount(totalAvailable)}
                </p>
                <div className="flex size-8 items-center justify-center rounded-lg bg-green-50 dark:bg-green-950/30">
                  <TrendingUp className="size-4 text-green-600 dark:text-green-400" />
                </div>
              </div>
            </div>
            <div className="flex flex-col gap-1 sm:px-6">
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Used</p>
              <div className="flex items-center justify-between">
                <p className="text-2xl font-bold tracking-tight text-red-600 dark:text-red-400">
                  {formatDayCount(totalUsed)}
                </p>
                <div className="flex size-8 items-center justify-center rounded-lg bg-red-50 dark:bg-red-950/30">
                  <TrendingDown className="size-4 text-red-600 dark:text-red-400" />
                </div>
              </div>
            </div>
            <div className="flex flex-col gap-1 sm:px-6">
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Pending
              </p>
              <div className="flex items-center justify-between">
                <p className="text-2xl font-bold tracking-tight text-amber-600 dark:text-amber-400">
                  {formatDayCount(totalPending)}
                </p>
                <div className="flex size-8 items-center justify-center rounded-lg bg-yellow-50 dark:bg-yellow-950/30">
                  <Clock className="size-4 text-yellow-600 dark:text-yellow-400" />
                </div>
              </div>
            </div>
          </div>
        </Card>

        <Tabs
          value={activeTab}
          onValueChange={setActiveTab}
          className="space-y-4"
        >
          <div className="flex items-center justify-between">
            <TabsList>
              <TabsTrigger value="balances">Leave Balances</TabsTrigger>
              <TabsTrigger value="transactions">
                Transaction History
              </TabsTrigger>
            </TabsList>
            <Button variant="outline" size="sm" onClick={handleExport}>
              <Download className="mr-2 h-4 w-4" />
              Export {activeTab === 'balances' ? 'Balances' : 'Transactions'}
            </Button>
          </div>

          <TabsContent value="balances" className="space-y-4">
            <BalancesTabContent
              balanceSummary={balanceSummary}
              isLoading={balanceLoading}
              selectedYear={selectedYear}
              years={years}
              onYearChange={setSelectedYear}
            />
          </TabsContent>

          <TabsContent value="transactions" className="space-y-4">
            <TransactionsTabContent
              transactions={transactions}
              isLoading={transactionsLoading}
              selectedYear={selectedYear}
              years={years}
              onYearChange={setSelectedYear}
            />
          </TabsContent>
        </Tabs>
      </div>
    </OrgGuard>
  );
}
