/**
 * Helpers for the customer payment screens: the filters of the list and the
 * query they become, and how a payment's invoices are named in a row.
 */
import {
  CustomerPaymentStatus,
  type Payment,
} from '@tornotron/echno-core/finance/types';
import type { PaymentListParams } from '@tornotron/echno-core/finance-payment/services';

/** Sentinel for "no filter": Radix Select cannot hold an empty string value. */
export const ALL = 'ALL';

/** The list's filters, as the controls hold them. */
export interface CustomerPaymentFilters {
  status: CustomerPaymentStatus | typeof ALL;
  customerId: string;
  /** Set from the link on an invoice; there is no control for it. */
  invoiceId?: string;
  /** `YYYY-MM-DD`, or empty for no lower bound. */
  from: string;
  /** `YYYY-MM-DD`, or empty for no upper bound. */
  to: string;
}

export const NO_FILTERS: CustomerPaymentFilters = {
  status: ALL,
  customerId: ALL,
  from: '',
  to: '',
};

/** The labels of the two statuses, as the badges read. */
export const customerPaymentStatusLabels: Record<
  CustomerPaymentStatus,
  string
> = {
  [CustomerPaymentStatus.POSTED]: 'Posted',
  [CustomerPaymentStatus.REVERSED]: 'Reversed',
};

/**
 * The list query for these filters and this page. A filter left at its empty
 * value is not sent, so that dimension stays unfiltered on the server.
 *
 * @param filters - The controls' values.
 * @param page - 1-based page, as the pager counts.
 * @param pageSize - Rows per page.
 */
export function filtersToParams(
  filters: CustomerPaymentFilters,
  page: number,
  pageSize: number
): PaymentListParams {
  const params: PaymentListParams = { pageNo: page - 1, pageSize };
  if (filters.status !== ALL) params.status = filters.status;
  if (filters.customerId !== ALL) params.customerId = filters.customerId;
  if (filters.invoiceId) params.invoiceId = filters.invoiceId;
  if (filters.from) params.from = filters.from;
  if (filters.to) params.to = filters.to;
  return params;
}

/** Whether any filter narrows the list, for the empty state's wording. */
export function isFiltered(filters: CustomerPaymentFilters): boolean {
  return (
    filters.status !== ALL ||
    filters.customerId !== ALL ||
    !!filters.invoiceId ||
    !!filters.from ||
    !!filters.to
  );
}

/**
 * Why the date range cannot be asked for, or undefined when it can. The
 * server refuses a start after the end with a 400; saying so beside the
 * fields is clearer than an error toast.
 */
export function dateRangeError(from: string, to: string): string | undefined {
  return from && to && from > to
    ? 'The start date is after the end date.'
    : undefined;
}

/** The numbers of the invoices a payment settled, each once, in order. */
export function invoiceNumbersOf(
  payment: Pick<Payment, 'allocations'>
): string {
  const seen = new Set<string>();
  for (const allocation of payment.allocations) {
    if (allocation.invoiceNumber) seen.add(allocation.invoiceNumber);
  }
  return [...seen].join(', ');
}
