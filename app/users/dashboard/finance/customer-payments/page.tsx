'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  useFinanceCustomers,
  useFinancePayments,
} from '@tornotron/echno-core/finance/hooks';
import { CustomerPaymentStatus } from '@tornotron/echno-core/finance/types';
import { Card } from '@/components/shadcn/card';
import { DateRangePicker } from '@/components/shadcn/date-picker';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/shadcn/select';
import {
  ErrorState,
  FilterBar,
  FilterField,
  ListSkeleton,
  PageHeader,
  PageSkeleton,
  Pagination,
} from '@/components/common';
import { AccessGate } from '@/components/common/access-gate';
import { ActiveFilterChip } from '@/components/common/active-filter-chip';
import { routes } from '@/nav';
import { FINANCE_LEDGER_ACCESS } from '@/nav/access/roles';
import {
  ALL,
  CustomerPaymentsTable,
  NO_FILTERS,
  customerPaymentStatusLabels,
  dateRangeError,
  filtersToParams,
  isFiltered,
  type CustomerPaymentFilters,
} from '@/features/customer-payments';

const PAGE_SIZE = 20;

/** Customers offered in the filter. A tenant's customers are a short list. */
const CUSTOMER_OPTIONS = 500;

/**
 * Payments received from customers (`GET /finance/payments/web`), newest
 * first, with status, customer and date filters. An invoice's "see all" link
 * opens this list filtered to that invoice. Each payment opens its own page,
 * where a reversal can be asked for.
 */
function CustomerPaymentsPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const invoiceId = searchParams.get('invoiceId') ?? undefined;
  const invoiceNumber = searchParams.get('invoice') ?? undefined;
  const [filters, setFilters] = useState<CustomerPaymentFilters>(NO_FILTERS);
  const [page, setPage] = useState(1);
  const { data: customers } = useFinanceCustomers({ size: CUSTOMER_OPTIONS });

  const rangeError = dateRangeError(filters.from, filters.to);
  const applied = { ...filters, invoiceId };
  const { data, isLoading, isError, refetch } = useFinancePayments(
    filtersToParams(applied, page, PAGE_SIZE),
    { enabled: !rangeError }
  );

  function change(next: Partial<CustomerPaymentFilters>) {
    setFilters((current) => ({ ...current, ...next }));
    setPage(1);
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title="Customer Payments"
        description="Payments received from customers and the invoices each one settled."
        help={
          <p>
            Open a payment to see its allocations or to ask for it to be
            reversed.
          </p>
        }
      />

      <FilterBar
        onClear={isFiltered(filters) ? () => change(NO_FILTERS) : undefined}
      >
        <FilterField
          label="Status"
          htmlFor="customer-payment-status"
          className="sm:w-44"
        >
          <Select
            value={filters.status}
            onValueChange={(value) =>
              change({ status: value as CustomerPaymentStatus | typeof ALL })
            }
          >
            <SelectTrigger id="customer-payment-status" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All statuses</SelectItem>
              {Object.values(CustomerPaymentStatus).map((value) => (
                <SelectItem key={value} value={value}>
                  {customerPaymentStatusLabels[value]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FilterField>
        <FilterField
          label="Customer"
          htmlFor="customer-payment-customer"
          className="sm:w-56"
        >
          <Select
            value={filters.customerId}
            onValueChange={(value) => change({ customerId: value })}
          >
            <SelectTrigger id="customer-payment-customer" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All customers</SelectItem>
              {(customers ?? []).map((customer) => (
                <SelectItem key={customer.id} value={customer.id}>
                  {customer.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FilterField>
        <FilterField
          label="Payment date"
          htmlFor="customer-payment-from"
          className="sm:w-64"
        >
          <DateRangePicker
            fromId="customer-payment-from"
            className="w-full"
            from={filters.from}
            to={filters.to}
            onChange={change}
          />
        </FilterField>
      </FilterBar>

      {invoiceId && (
        <ActiveFilterChip
          label="Invoice"
          name={invoiceNumber ?? 'Selected invoice'}
          onDismiss={() => {
            setPage(1);
            router.replace(routes.finance.customerPayments.href);
          }}
        />
      )}
      {rangeError && (
        <p role="alert" className="text-destructive text-sm">
          {rangeError}
        </p>
      )}

      <Card className="gap-0 overflow-hidden py-0">
        {rangeError ? null : isLoading ? (
          <ListSkeleton label="Loading customer payments" />
        ) : isError ? (
          <ErrorState
            title="Could not load the customer payments"
            onRetry={() => void refetch()}
          />
        ) : (
          <CustomerPaymentsTable
            payments={data?.content ?? []}
            emptyTitle={
              isFiltered(applied)
                ? 'No payments match these filters'
                : 'No customer payments yet'
            }
            emptyDescription="A payment appears here once it is recorded against a customer's invoices."
          />
        )}
      </Card>
      {!rangeError && data && data.totalPages > 1 && (
        <Pagination
          currentPage={page}
          totalPages={data.totalPages}
          onPageChange={setPage}
        />
      )}
    </div>
  );
}

export default function CustomerPaymentsPage() {
  return (
    <AccessGate
      config={FINANCE_LEDGER_ACCESS}
      subject="view customer payments"
      allowed="roles your organization has given this permission"
      backHref={routes.finance.href}
      backLabel="Back to Finance"
    >
      <Suspense fallback={<PageSkeleton />}>
        <CustomerPaymentsPageContent />
      </Suspense>
    </AccessGate>
  );
}
