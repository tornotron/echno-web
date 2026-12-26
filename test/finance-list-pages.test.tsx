/**
 * The expenses, receipts and budgets lists read the backend. Each must show the
 * returned rows, an empty state when there are none, and an error state when the
 * request fails, never stand-in data.
 */
import {
  afterAll,
  afterEach,
  describe,
  expect,
  mock,
  spyOn,
  test,
} from 'bun:test';
import { createElement, type ComponentType, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, waitFor } from '@testing-library/react';
import { financeProjectBudgetService } from '@tornotron/echno-core/finance-project-budget/services';
import { formatBudgetAmount } from '@/features/project-budget/utils/format';
import { expensesService } from '@/services/expenses-service';
import { receiptsService } from '@/services/receipts-service';

const RENDER_TIMEOUT_MS = 30_000;

/** `mock.module` is process wide, so each stand-in applies to this file only. */
let active = true;
const noop = () => {};

import * as realNavigation from 'next/navigation';
const navigation = { ...realNavigation };

mock.module('next/navigation', () => ({
  ...navigation,
  useSearchParams: () =>
    active ? new URLSearchParams() : navigation.useSearchParams(),
  usePathname: () => (active ? '/users/dashboard' : navigation.usePathname()),
  useRouter: () =>
    active
      ? { replace: noop, push: noop, prefetch: noop }
      : navigation.useRouter(),
}));

import * as realEmployeeHooks from '@tornotron/echno-core/employee/hooks';
const employeeHooks = { ...realEmployeeHooks };

mock.module('@tornotron/echno-core/employee/hooks', () => ({
  ...employeeHooks,
  useEmployeeLookup: () =>
    active ? { data: [] } : employeeHooks.useEmployeeLookup(),
}));

import * as realProjectHooks from '@tornotron/echno-core/project/hooks';
const projectHooks = { ...realProjectHooks };
const PROJECTS = [{ id: 1, projectName: 'Marina Towers' }];
let projects: typeof PROJECTS = PROJECTS;

mock.module('@tornotron/echno-core/project/hooks', () => ({
  ...projectHooks,
  useProjects: () =>
    active
      ? { data: projects, isLoading: false, isError: false }
      : projectHooks.useProjects(),
}));

import * as realUseCan from '@/hooks/use-can';
const useCanModule = { ...realUseCan };

mock.module('@/hooks/use-can', () => ({
  ...useCanModule,
  useCan: (config: Parameters<typeof useCanModule.useCan>[0]) =>
    active ? { allowed: true, isLoading: false } : useCanModule.useCan(config),
}));

const { default: ExpensesPage } =
  await import('@/app/users/dashboard/finance/expenses/page');
const { default: ReceiptsPage } =
  await import('@/app/users/dashboard/finance/receipts/page');
const { default: BudgetsPage } =
  await import('@/app/users/dashboard/finance/budgets/page');

const expensesSpy = spyOn(expensesService, 'getAll');
const receiptsSpy = spyOn(receiptsService, 'getAll');
const budgetSpy = spyOn(financeProjectBudgetService, 'getCostControl');

function show(Page: ComponentType) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(createElement(Page), {
    wrapper: ({ children }: { children: ReactNode }) =>
      createElement(QueryClientProvider, { client }, children),
  });
}

async function expectText(container: HTMLElement, text: string) {
  await waitFor(() => expect(container.textContent).toContain(text));
}

afterEach(() => {
  cleanup();
  projects = PROJECTS;
});

afterAll(() => {
  active = false;
  expensesSpy.mockRestore();
  receiptsSpy.mockRestore();
  budgetSpy.mockRestore();
});

describe('expenses list', () => {
  test(
    'shows the expenses the backend returns',
    async () => {
      expensesSpy.mockResolvedValue([
        {
          id: 1,
          expenseNumber: 'EXP-0001',
          description: 'Scaffold hire',
          category: 'equipment',
          type: 'direct',
          status: 'pending',
          totalAmount: 1200,
          paidAmount: 200,
          balanceAmount: 1000,
          expenseDate: new Date('2026-12-01'),
        },
      ] as never);

      const { container } = show(ExpensesPage);

      await expectText(container, 'EXP-0001');
      expect(container.textContent).toContain('Scaffold hire');
    },
    RENDER_TIMEOUT_MS
  );

  test(
    'shows an empty state when there are none',
    async () => {
      expensesSpy.mockResolvedValue([]);
      await expectText(show(ExpensesPage).container, 'No expenses found');
    },
    RENDER_TIMEOUT_MS
  );

  test(
    'shows an error state when the request fails',
    async () => {
      expensesSpy.mockRejectedValue(new Error('down'));
      await expectText(show(ExpensesPage).container, 'Failed to load expenses');
    },
    RENDER_TIMEOUT_MS
  );
});

describe('receipts list', () => {
  test(
    'shows the receipts the backend returns, with the project name',
    async () => {
      receiptsSpy.mockResolvedValue([
        {
          id: 1,
          receiptNumber: 'RCT-0001',
          type: 'payment',
          status: 'issued',
          projectId: 1,
          receivedFrom: 'Asset Homes',
          amount: 5000,
          receiptDate: new Date('2026-12-01'),
          paymentMethod: 'UPI',
        },
      ] as never);

      const { container } = show(ReceiptsPage);

      await expectText(container, 'RCT-0001');
      expect(container.textContent).toContain('Marina Towers');
    },
    RENDER_TIMEOUT_MS
  );

  test(
    'shows an empty state when there are none',
    async () => {
      receiptsSpy.mockResolvedValue([]);
      await expectText(show(ReceiptsPage).container, 'No receipts found');
    },
    RENDER_TIMEOUT_MS
  );

  test(
    'shows an error state when the request fails',
    async () => {
      receiptsSpy.mockRejectedValue(new Error('down'));
      await expectText(show(ReceiptsPage).container, 'Failed to load receipts');
    },
    RENDER_TIMEOUT_MS
  );
});

describe('budgets list', () => {
  test(
    'shows each project with its cost-control totals',
    async () => {
      budgetSpy.mockResolvedValue({
        totals: {
          allocated: 900,
          committed: 100,
          spent: 1000,
          remaining: -200,
          overBudget: true,
        },
      } as never);

      const { container } = show(BudgetsPage);

      await expectText(container, 'Marina Towers');
      expect(budgetSpy).toHaveBeenCalledWith(1);
      // The name comes from the projects hook, so check the roll-up's own figures.
      await waitFor(() => {
        const row = [...container.querySelectorAll('tbody tr')]
          .map((tr) => tr.textContent ?? '')
          .find((text) => text.includes('Marina Towers'));
        for (const amount of [900, 100, 1000, -200]) {
          expect(row).toContain(formatBudgetAmount(amount));
        }
        expect(row).toMatch(/over budget/i);
      });
    },
    RENDER_TIMEOUT_MS
  );

  test(
    'shows an empty state when there are no projects',
    async () => {
      projects = [];
      await expectText(show(BudgetsPage).container, 'No project budgets yet');
    },
    RENDER_TIMEOUT_MS
  );
});
