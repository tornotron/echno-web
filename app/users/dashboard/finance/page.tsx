'use client';

import Link from 'next/link';
import {
  ArrowRight,
  Banknote,
  FilePlus,
  HandCoins,
  ReceiptText,
} from 'lucide-react';
import { navById } from '@/nav';
import { PageHeader } from '@/components/common';
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/shadcn/card';
import { Can } from '@/components/common/can';
import {
  CONSTRUCTION_INVOICES_ACCESS,
  EXPENSE_CREATE_ACCESS,
  FINANCE_CREATE_ACCESS,
  OPEN_ACCESS,
} from '@/nav/access/roles';
import { routes } from '@/nav';
import { cn } from '@/lib/utils/index';
import { useCan } from '@/hooks/use-can';
import { useInvoices } from '@/hooks/invoices';
import { ActionRibbon } from '@/components/shared/action-ribbon';
import { AttentionCard } from '@/components/shared/attention-card';
import { selectFinanceAttention } from '@/lib/dashboard/attention';

// Finance landing hub. The module cards are derived from the composed
// navigation tree so the labels, icons and ordering always match the sidebar
// and there is a single source of truth to maintain.
const financeModules = (navById.finance?.children ?? []).filter(
  (item) => !item.sidebarHidden && !item.isDynamic && !item.nonInteractive
);

export default function FinancePage() {
  // Each action carries the gate of the "New" button on its own list page.
  const { allowed: canCreateFinance } = useCan(FINANCE_CREATE_ACCESS);
  const { allowed: canCreateExpense } = useCan(EXPENSE_CREATE_ACCESS);
  const { allowed: canReadInvoices } = useCan(CONSTRUCTION_INVOICES_ACCESS);
  const invoicesQuery = useInvoices({ enabled: canReadInvoices });
  const attention = selectFinanceAttention(
    canReadInvoices ? (invoicesQuery.data ?? []) : [],
    new Date()
  );

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title="Finance"
        description="Manage receipts, payments, invoices, expenses, budgets and the ledger from one place."
      />

      <ActionRibbon
        label="Finance actions"
        actions={[
          {
            label: 'New Receipt',
            icon: HandCoins,
            href: routes.finance.receipts.new,
            hidden: !canCreateExpense,
          },
          {
            label: 'New Payment',
            icon: Banknote,
            href: routes.finance.payments.new,
            hidden: !canCreateFinance,
          },
          {
            label: 'New Invoice',
            icon: FilePlus,
            href: routes.finance.invoices.new,
            hidden: !canCreateFinance,
          },
          {
            label: 'New Expense',
            icon: ReceiptText,
            href: routes.finance.expenses.new,
            hidden: !canCreateExpense,
          },
        ]}
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div
          className={cn(
            'grid grid-cols-1 gap-3 sm:grid-cols-2',
            canReadInvoices ? 'xl:col-span-2' : 'lg:grid-cols-3 xl:col-span-3'
          )}
        >
          {financeModules.map((module) => {
            const Icon = module.icon;
            return (
              <Can key={module.id} config={module.access ?? OPEN_ACCESS}>
                <Link
                  href={module.path}
                  className="group rounded-lg focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:outline-none"
                >
                  <Card className="h-full gap-0 p-5 transition-colors group-hover:border-zinc-300 dark:group-hover:border-zinc-700">
                    <CardHeader className="gap-2 p-0">
                      <div className="flex items-center justify-between">
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-zinc-100 dark:bg-zinc-800">
                          {Icon && (
                            <Icon className="size-4 text-zinc-600 dark:text-zinc-400" />
                          )}
                        </div>
                        <ArrowRight className="dark:text-muted-foreground size-4 text-zinc-300 transition-colors group-hover:text-zinc-500 dark:group-hover:text-zinc-400" />
                      </div>
                      <CardTitle className="text-base">
                        {module.label}
                      </CardTitle>
                      {module.description && (
                        <CardDescription>{module.description}</CardDescription>
                      )}
                    </CardHeader>
                  </Card>
                </Link>
              </Can>
            );
          })}
        </div>

        {/* Information column: operations live on the action ribbon. */}
        {canReadInvoices && (
          <div className="space-y-6">
            <AttentionCard
              data-testid="finance-attention"
              description="Overdue invoices and invoices awaiting approval"
              items={attention.items}
              total={attention.total}
              isLoading={invoicesQuery.isLoading}
              emptyText="Nothing overdue or awaiting approval"
            />
          </div>
        )}
      </div>
    </div>
  );
}
