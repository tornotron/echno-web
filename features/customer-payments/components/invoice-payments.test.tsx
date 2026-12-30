/**
 * The payments under an open invoice row: read for that invoice only, a few
 * at a time, with a link to the full list filtered to it when there are more.
 */
import { afterAll, afterEach, describe, expect, mock, test } from 'bun:test';
import { cleanup, render } from '@testing-library/react';
import * as realFinanceHooks from '@tornotron/echno-core/finance/hooks';
import { CustomerPaymentStatus } from '@tornotron/echno-core/finance/types';
import { routes } from '@/nav';

const asked: unknown[] = [];
let answer: { data?: unknown; isLoading: boolean; isError: boolean } = {
  isLoading: false,
  isError: false,
};

const savedHooks = { ...realFinanceHooks };
afterAll(() => {
  mock.module('@tornotron/echno-core/finance/hooks', () => savedHooks);
});
mock.module('@tornotron/echno-core/finance/hooks', () => ({
  ...realFinanceHooks,
  useFinancePayments: (params: unknown) => {
    asked.push(params);
    return answer;
  },
}));

const { InvoicePayments, INVOICE_PAYMENTS_SHOWN, invoicePaymentsHref } =
  await import('./invoice-payments');

afterEach(() => {
  cleanup();
  asked.length = 0;
});

const INVOICE = 'b2c3d4e5-0000-4000-8000-000000000001';

function page(total: number) {
  return {
    content: [
      {
        id: 'c1d2e3f4-0000-4000-8000-000000000001',
        paymentNumber: 'PAY-2026-0031',
        status: CustomerPaymentStatus.REVERSED,
        paymentDate: '2026-08-10',
        amount: 20_000,
        allocations: [],
      },
    ],
    totalElements: total,
    totalPages: Math.ceil(total / INVOICE_PAYMENTS_SHOWN),
    number: 0,
    size: INVOICE_PAYMENTS_SHOWN,
    hasMore: total > INVOICE_PAYMENTS_SHOWN,
  };
}

describe('the payments on one invoice', () => {
  test('asks for this invoice only, a few at a time', () => {
    answer = { data: page(1), isLoading: false, isError: false };
    render(
      <InvoicePayments invoiceId={INVOICE} invoiceNumber="INV-2026-0042" />
    );

    expect(asked[0]).toEqual({
      invoiceId: INVOICE,
      pageSize: INVOICE_PAYMENTS_SHOWN,
    });
    const text = document.body.textContent ?? '';
    expect(text.includes('PAY-2026-0031')).toBe(true);
    expect(text.includes('Reversed')).toBe(true);
    expect(text.includes('See all')).toBe(false);
  });

  test('points at the filtered list when there are more than it shows', () => {
    answer = { data: page(8), isLoading: false, isError: false };
    render(
      <InvoicePayments invoiceId={INVOICE} invoiceNumber="INV-2026-0042" />
    );

    const more = [...document.body.querySelectorAll('a')].find((a) =>
      a.textContent?.includes('See all 8 payments')
    );
    expect(more?.getAttribute('href')).toBe(
      invoicePaymentsHref(INVOICE, 'INV-2026-0042')
    );
  });

  test('the filtered list link names the invoice for the filter chip', () => {
    const href = invoicePaymentsHref(INVOICE, 'INV-2026-0042');
    expect(href.startsWith(`${routes.finance.customerPayments.href}?`)).toBe(
      true
    );
    const query = new URLSearchParams(href.split('?')[1]);
    expect(query.get('invoiceId')).toBe(INVOICE);
    expect(query.get('invoice')).toBe('INV-2026-0042');
  });

  test('says when there are none, and when they could not be read', () => {
    answer = {
      data: { ...page(0), content: [] },
      isLoading: false,
      isError: false,
    };
    render(
      <InvoicePayments invoiceId={INVOICE} invoiceNumber="INV-2026-0042" />
    );
    expect(document.body.textContent?.includes('No payments yet')).toBe(true);
    cleanup();

    answer = { isLoading: false, isError: true };
    render(
      <InvoicePayments invoiceId={INVOICE} invoiceNumber="INV-2026-0042" />
    );
    expect(
      document.body.textContent?.includes('Could not load the payments')
    ).toBe(true);
  });
});
