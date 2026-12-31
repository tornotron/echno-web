import { afterEach, describe, expect, mock, test } from 'bun:test';
import { grantPageAccess } from '@/test/grant-page-access';
import { createElement } from 'react';
import { cleanup, render } from '@testing-library/react';
import * as realNavigation from 'next/navigation';
import * as realEmployeeHooks from '@tornotron/echno-core/employee/hooks';
import * as realProjectHooks from '@tornotron/echno-core/project/hooks';
import * as realInspectionHooks from '@/hooks/inspection';

/**
 * An employee link reaches the overview as `?employeeId=8&role=inspector`. The
 * list is paged on the server, so the filter has to be part of the request:
 * narrowing the fetched rows would miss everything past the first page.
 */

let search = '';

mock.module('next/navigation', () => ({
  ...realNavigation,
  useSearchParams: () => new URLSearchParams(search),
  usePathname: () => '/users/dashboard/inspections',
  useRouter: () => ({ replace: () => {} }),
}));

mock.module('@tornotron/echno-core/employee/hooks', () => ({
  ...realEmployeeHooks,
  useEmployeeLookup: () => ({ data: [{ id: 8, name: 'Ravi Kumar' }] }),
}));

mock.module('@tornotron/echno-core/project/hooks', () => ({
  ...realProjectHooks,
  useProjects: () => ({ data: [] }),
}));

const pageCalls: Array<Record<string, unknown>> = [];
/** The list's own reads; the Needs Attention card reads scheduled rows too. */
const listCalls = {
  at: (index: number) => pageCalls.filter((c) => c.size === 10).at(index),
};

mock.module('@/hooks/inspection', () => ({
  ...realInspectionHooks,
  useInspectionStatsRows: () => ({ data: undefined, isLoading: false }),
  useInspectionStats: () => ({ data: undefined, isLoading: false }),
  useInspectionPage: (params: Record<string, unknown>) => {
    pageCalls.push(params);
    return { data: undefined, isLoading: false };
  },
  useNcrPage: () => ({ data: undefined, isLoading: false }),
}));

mock.module('@/features/inspections/components/inspection-table', () => ({
  InspectionTable: () => null,
}));

grantPageAccess();

const { default: InspectionsPage } = await import('./page');

afterEach(() => {
  cleanup();
  pageCalls.length = 0;
  search = '';
});

// Radix selects go through the DOM shim, which overruns the default budget.
const RENDER_TIMEOUT_MS = 20_000;

describe('the inspections overview reads the inspector filter from the URL', () => {
  test(
    'an inspector link narrows the list request',
    () => {
      search = 'employeeId=8&role=inspector';
      const { container } = render(createElement(InspectionsPage));

      expect(listCalls.at(-1)?.inspectorId).toBe(8);
      expect(container.textContent).toInclude('Ravi Kumar');
    },
    RENDER_TIMEOUT_MS
  );

  test(
    'a filter for another role asks for every inspector',
    () => {
      search = 'employeeId=8&role=raiser';
      render(createElement(InspectionsPage));

      expect(listCalls.at(-1)?.inspectorId).toBeUndefined();
    },
    RENDER_TIMEOUT_MS
  );
});
