import { afterAll, afterEach, describe, expect, mock, test } from 'bun:test';
import { createElement, type ReactNode } from 'react';
import { cleanup, render as renderBare } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import * as realIndentHooks from '@tornotron/echno-core/indents/hooks';
import * as realNavigation from 'next/navigation';
import * as realAccessGate from '@/components/common/access-gate';
import { grantPageAccess } from '@/test/grant-page-access';

grantPageAccess();

/**
 * The indent list searches and filters in the browser, so it has to hold every
 * indent: reading one page of 200 left the search short of anything older.
 * The header figures are the server's counts (echno-backend#1130).
 */

const navigation = { ...realNavigation };
const hooks = { ...realIndentHooks };
const accessGate = { ...realAccessGate };

// Who may open the page is the route gate's own concern.
mock.module('@/components/common/access-gate', () => ({
  AccessGate: ({ children }: { children: ReactNode }) => children,
}));

mock.module('next/navigation', () => ({
  ...navigation,
  useSearchParams: () => new URLSearchParams(''),
  usePathname: () => '/users/dashboard/resources/indents',
  useRouter: () => ({ push: () => {}, replace: () => {} }),
}));

const rows = Array.from({ length: 230 }, (_, index) => ({
  id: index + 1,
  indentNumber: `IND-${index + 1}`,
  status: 'pending',
  projectName: 'Riverside',
  createdBy: { id: 1, name: 'Ravi Kumar' },
}));

/** What the figures read answers; a test may make it fail. */
let figures: { data?: unknown; isError: boolean } = {
  data: {
    total: 1234,
    byStatus: {
      ON_SITE: 400,
      DELAYED: 4,
      PENDING: 777,
      ORDERED: 53,
      CANCELLED: 0,
    },
    open: 834,
    overdue: 9,
  },
  isError: false,
};

mock.module('@tornotron/echno-core/indents/hooks', () => ({
  ...hooks,
  useAllIndentSummaries: () => ({
    data: rows,
    isLoading: false,
    isError: false,
  }),
  useIndentStats: () => figures,
}));

/** What the page handed its table, newest last. */
const tables: Array<{ filteredCount: number; totalPages: number }> = [];

mock.module('@/features/indents/components', () => ({
  IndentTable: (props: { filteredCount: number; totalPages: number }) => {
    tables.push(props);
    return null;
  },
}));

/** Renders inside a query client: the employee filter reads its lookup through one. */
function render(element: ReturnType<typeof createElement>) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, enabled: false } },
  });
  return renderBare(createElement(QueryClientProvider, { client }, element));
}

const pageModule = await import('./page');
const IndentsPage = pageModule.default;

afterEach(cleanup);
afterAll(() => {
  mock.module('next/navigation', () => navigation);
  mock.module('@/components/common/access-gate', () => accessGate);
  mock.module('@tornotron/echno-core/indents/hooks', () => hooks);
});

describe('the indent list', () => {
  test('pages every indent, past the old 200-row read', () => {
    render(createElement(IndentsPage));
    expect(tables.at(-1)?.filteredCount).toBe(230);
    expect(tables.at(-1)?.totalPages).toBe(23);
  });

  test('shows the server counts, not the rows it loaded', () => {
    const screen = render(createElement(IndentsPage));
    expect(screen.getByText('1234')).toBeTruthy();
    expect(screen.getByText('777')).toBeTruthy();
    expect(screen.getByText('53')).toBeTruthy();
    expect(screen.getByText('400')).toBeTruthy();
    expect(screen.queryByText('230')).toBeNull();
  });

  test('a failed figures read shows dashes, never zeros', () => {
    const before = figures;
    figures = { isError: true };
    try {
      const screen = render(createElement(IndentsPage));
      expect(screen.getAllByText('—').length).toBe(4);
      expect(screen.queryByText('0')).toBeNull();
    } finally {
      figures = before;
    }
  });
});
