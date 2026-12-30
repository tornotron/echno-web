/**
 * Each row opens the payment's page, where its reversal is asked for, and
 * says whether the payment still stands.
 */
import { afterEach, describe, expect, test } from 'bun:test';
import { cleanup, render } from '@testing-library/react';
import {
  CustomerPaymentStatus,
  type Payment,
} from '@tornotron/echno-core/finance/types';
import { routes } from '@/nav';
import { CustomerPaymentsTable } from './customer-payments-table';

afterEach(cleanup);

function payment(over: Partial<Payment> = {}): Payment {
  return {
    id: 'c1d2e3f4-0000-4000-8000-000000000001',
    paymentNumber: 'PAY-2026-0031',
    status: CustomerPaymentStatus.POSTED,
    customerName: 'Riverside Builders',
    paymentDate: '2026-08-10',
    amount: 20_000,
    externalReference: 'UTR123',
    allocations: [
      { id: 'a1', invoiceNumber: 'INV-2026-0042', allocatedAmount: 12_000 },
      { id: 'a2', invoiceNumber: 'INV-2026-0043', allocatedAmount: 8000 },
    ],
    ...over,
  };
}

function show(rows: Payment[], compact = false) {
  render(
    <CustomerPaymentsTable
      payments={rows}
      compact={compact}
      emptyTitle="Nothing here"
      emptyDescription="No payments."
    />
  );
}

describe('a page of customer payments', () => {
  test('each row links to the payment and shows what it settled', () => {
    show([payment()]);
    const link = document.body.querySelector('a');
    expect(link?.textContent).toBe('PAY-2026-0031');
    expect(link?.getAttribute('href')).toBe(
      routes.finance.customerPayments.detail(
        'c1d2e3f4-0000-4000-8000-000000000001'
      ).href
    );
    const text = document.body.textContent ?? '';
    expect(text.includes('Riverside Builders')).toBe(true);
    expect(text.includes('INV-2026-0042, INV-2026-0043')).toBe(true);
    expect(text.includes('20,000')).toBe(true);
    expect(text.includes('UTR123')).toBe(true);
    expect(text.includes('Posted')).toBe(true);
  });

  test('a reversed payment carries the Reversed badge', () => {
    show([payment({ status: CustomerPaymentStatus.REVERSED })]);
    const text = document.body.textContent ?? '';
    expect(text.includes('Reversed')).toBe(true);
    expect(text.includes('Posted')).toBe(false);
  });

  test('a payment from a backend without the status shows no badge', () => {
    show([payment({ status: undefined })]);
    const text = document.body.textContent ?? '';
    expect(text.includes('Posted')).toBe(false);
    expect(text.includes('Reversed')).toBe(false);
  });

  test('the compact table under an invoice leaves out customer and invoices', () => {
    show([payment()], true);
    const text = document.body.textContent ?? '';
    expect(text.includes('Riverside Builders')).toBe(false);
    expect(text.includes('INV-2026-0043')).toBe(false);
    expect(text.includes('PAY-2026-0031')).toBe(true);
  });

  test('an empty page says so', () => {
    show([]);
    expect(document.body.textContent?.includes('Nothing here')).toBe(true);
    expect(
      document.body.querySelectorAll('[data-testid="customer-payment-row"]')
        .length
    ).toBe(0);
  });
});
