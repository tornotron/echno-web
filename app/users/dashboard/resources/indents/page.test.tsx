import { afterAll, afterEach, describe, expect, mock, test } from 'bun:test';
import { createElement, type ReactNode } from 'react';
import { cleanup, render } from '@testing-library/react';
import * as realIndentHooks from '@tornotron/echno-core/indents/hooks';
import * as realNavigation from 'next/navigation';
import * as realAccessGate from '@/components/common/access-gate';
import { grantPageAccess } from '@/test/grant-page-access';

grantPageAccess();

/**
 * The indent list searches, filters and counts in the browser, so it has to
 * hold every indent. Reading one page of 200 left the totals and the search
 * short of anything older.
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

mock.module('@tornotron/echno-core/indents/hooks', () => ({
  ...hooks,
  useAllIndentSummaries: () => ({
    data: rows,
    isLoading: false,
    isError: false,
  }),
}));

/** What the page handed its table, newest last. */
const tables: Array<{ filteredCount: number; totalPages: number }> = [];

mock.module('@/features/indents/components', () => ({
  IndentTable: (props: { filteredCount: number; totalPages: number }) => {
    tables.push(props);
    return null;
  },
}));

const pageModule = await import('./page');
const IndentsPage = pageModule.default;

afterEach(cleanup);
afterAll(() => {
  mock.module('next/navigation', () => navigation);
  mock.module('@/components/common/access-gate', () => accessGate);
  mock.module('@tornotron/echno-core/indents/hooks', () => hooks);
});

describe('the indent list', () => {
  test('counts and pages every indent, past the old 200-row read', () => {
    const screen = render(createElement(IndentsPage));
    expect(screen.getAllByText('230').length).toBeGreaterThan(0);
    expect(tables.at(-1)?.filteredCount).toBe(230);
    expect(tables.at(-1)?.totalPages).toBe(23);
  });
});
