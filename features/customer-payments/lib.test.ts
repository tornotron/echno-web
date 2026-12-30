/**
 * The customer payment list's filters become the query the server reads: an
 * unset filter is not sent, the pager's 1-based page becomes the server's
 * 0-based one, and a range that ends before it starts is stopped here.
 */
import { describe, expect, test } from 'bun:test';
import { CustomerPaymentStatus } from '@tornotron/echno-core/finance/types';
import {
  ALL,
  NO_FILTERS,
  dateRangeError,
  filtersToParams,
  invoiceNumbersOf,
  isFiltered,
} from './lib';

describe('the list query', () => {
  test('no filters asks for the page alone', () => {
    expect(filtersToParams(NO_FILTERS, 1, 20)).toEqual({
      pageNo: 0,
      pageSize: 20,
    });
    expect(isFiltered(NO_FILTERS)).toBe(false);
  });

  test('every filter set is sent', () => {
    const filters = {
      status: CustomerPaymentStatus.REVERSED,
      customerId: 'c1',
      invoiceId: 'i1',
      from: '2026-08-01',
      to: '2026-08-31',
    };
    expect(filtersToParams(filters, 3, 20)).toEqual({
      pageNo: 2,
      pageSize: 20,
      status: CustomerPaymentStatus.REVERSED,
      customerId: 'c1',
      invoiceId: 'i1',
      from: '2026-08-01',
      to: '2026-08-31',
    });
    expect(isFiltered(filters)).toBe(true);
  });

  test('an invoice alone counts as a filter', () => {
    expect(isFiltered({ ...NO_FILTERS, invoiceId: 'i1' })).toBe(true);
    expect(
      isFiltered({ ...NO_FILTERS, customerId: ALL, from: '2026-08-01' })
    ).toBe(true);
  });
});

describe('the date range', () => {
  test('a start after the end is refused before it is asked for', () => {
    expect(dateRangeError('2026-08-31', '2026-08-01')).toBe(
      'The start date is after the end date.'
    );
  });

  test('one day, an open end, or no range at all is fine', () => {
    expect(dateRangeError('2026-08-01', '2026-08-01')).toBeUndefined();
    expect(dateRangeError('2026-08-01', '')).toBeUndefined();
    expect(dateRangeError('', '2026-08-01')).toBeUndefined();
    expect(dateRangeError('', '')).toBeUndefined();
  });
});

test('a payment names each invoice it settled once', () => {
  expect(
    invoiceNumbersOf({
      allocations: [
        { id: 'a1', invoiceNumber: 'INV-1', allocatedAmount: 10 },
        { id: 'a2', invoiceNumber: 'INV-2', allocatedAmount: 10 },
        { id: 'a3', invoiceNumber: 'INV-1', allocatedAmount: 5 },
        { id: 'a4', allocatedAmount: 5 },
      ],
    })
  ).toBe('INV-1, INV-2');
  expect(invoiceNumbersOf({ allocations: [] })).toBe('');
});
