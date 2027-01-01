'use client';

import { StatTile, StatTileGrid } from '@/components/shared/stat-tiles';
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
import { useEmployeeBalanceSummary } from '@tornotron/echno-core/leave/hooks';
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
    useEmployeeBalanceSummary(employeeId, Number.parseInt(selectedYear));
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

        <StatTileGrid>
          <StatTile
            label="Total Entitlement"
            value={formatDayCount(totalAllocated)}
            icon={Calendar}
            tone="blue"
          />
          <StatTile
            label="Available"
            value={formatDayCount(totalAvailable)}
            icon={TrendingUp}
            tone="green"
          />
          <StatTile
            label="Used"
            value={formatDayCount(totalUsed)}
            icon={TrendingDown}
            tone="red"
          />
          <StatTile
            label="Pending"
            value={formatDayCount(totalPending)}
            icon={Clock}
            tone="amber"
          />
        </StatTileGrid>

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
