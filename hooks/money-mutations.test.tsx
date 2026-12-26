/**
 * After a money write, the list and the record it changed are refetched.
 * A stale row would still offer the action that was just taken.
 */
import { afterEach, describe, expect, spyOn, test } from 'bun:test';
import { createElement, type ReactNode } from 'react';
import { act, renderHook } from '@testing-library/react';
import {
  QueryClient,
  QueryClientProvider,
  type QueryKey,
} from '@tanstack/react-query';

import { expensesService } from '@/services/expenses-service';
import { invoicesService } from '@/services/invoices-service';
import { paymentsService } from '@/services/payments-service';
import { receiptsService } from '@/services/receipts-service';
import { expenseKeys } from './expenses/expense-keys';
import {
  useCreateExpense,
  useDeleteExpense,
  useUpdateExpense,
} from './expenses/use-expenses';
import { invoiceKeys } from './invoices/invoice-keys';
import { useCreateInvoice, useUpdateInvoice } from './invoices/use-invoices';
import { paymentKeys } from './payments/payment-keys';
import {
  useCancelPayment,
  useCreatePayment,
  useUpdatePayment,
  useVerifyPayment,
} from './payments/use-payments';
import { receiptKeys } from './receipts/receipt-keys';
import {
  useCreateReceipt,
  useDeleteReceipt,
  useUpdateReceipt,
} from './receipts/use-receipts';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Case = [
  name: string,
  hook: () => { mutateAsync: (vars: any) => Promise<unknown> },
  service: any,
  method: string,
  vars: unknown,
  args: unknown[],
  stale: QueryKey[],
];

const pay = [paymentKeys.lists(), paymentKeys.detail('p1')];

const cases: Case[] = [
  [
    'create payment',
    useCreatePayment,
    paymentsService,
    'create',
    { a: 1 },
    [{ a: 1 }],
    [paymentKeys.lists()],
  ],
  [
    'update payment',
    useUpdatePayment,
    paymentsService,
    'update',
    { id: 'p1', req: { a: 1 } },
    ['p1', { a: 1 }],
    pay,
  ],
  [
    'verify payment',
    useVerifyPayment,
    paymentsService,
    'verify',
    { id: 'p1' },
    ['p1'],
    pay,
  ],
  [
    'cancel payment',
    useCancelPayment,
    paymentsService,
    'cancel',
    { id: 'p1', reason: 'r' },
    ['p1', 'r'],
    pay,
  ],
  [
    'create invoice',
    useCreateInvoice,
    invoicesService,
    'create',
    { a: 1 },
    [{ a: 1 }],
    [invoiceKeys.lists()],
  ],
  [
    'update invoice',
    useUpdateInvoice,
    invoicesService,
    'update',
    { id: 'p1', req: { a: 1 } },
    ['p1', { a: 1 }],
    [invoiceKeys.lists(), invoiceKeys.detail('p1')],
  ],
  [
    'create expense',
    useCreateExpense,
    expensesService,
    'create',
    { amount: 1 },
    [{ amount: 1 }],
    [expenseKeys.lists()],
  ],
  [
    'update expense',
    useUpdateExpense,
    expensesService,
    'update',
    { id: 2, data: { amount: 1 } },
    [2, { amount: 1 }],
    [expenseKeys.lists(), expenseKeys.detail(2)],
  ],
  [
    'delete expense',
    useDeleteExpense,
    expensesService,
    'remove',
    2,
    [2],
    [expenseKeys.lists()],
  ],
  [
    'create receipt',
    useCreateReceipt,
    receiptsService,
    'create',
    { amount: 1 },
    [{ amount: 1 }],
    [receiptKeys.lists()],
  ],
  [
    'update receipt',
    useUpdateReceipt,
    receiptsService,
    'update',
    { id: 2, data: { amount: 1 } },
    [2, { amount: 1 }],
    [receiptKeys.lists(), receiptKeys.detail(2)],
  ],
  [
    'delete receipt',
    useDeleteReceipt,
    receiptsService,
    'remove',
    2,
    [2],
    [receiptKeys.lists()],
  ],
];

let undo = () => {};
afterEach(() => undo());

describe('money writes', () => {
  test.each(cases)(
    '%s',
    async (_name, hook, service, method, vars, args, stale) => {
      const spy = spyOn(service, method as never).mockImplementation(
        (async () => ({ id: 'p1' })) as never
      );
      undo = () => spy.mockRestore();
      const client = new QueryClient();
      for (const key of stale) client.setQueryData(key, []);
      const wrapper = ({ children }: { children: ReactNode }) =>
        createElement(QueryClientProvider, { client }, children);

      const { result } = renderHook(() => hook(), { wrapper });
      await act(async () => {
        await result.current.mutateAsync(vars);
      });

      expect(spy.mock.calls[0]).toEqual(args as never);
      expect(
        stale.map((key) => client.getQueryState(key)?.isInvalidated)
      ).toEqual(stale.map(() => true));
    }
  );
});
