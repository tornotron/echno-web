/**
 * The "Create Adjustment" button follows `inventory:create` on the access
 * matrix, through the real `useCan`: a role an organization made that holds
 * the permission sees it without any of the old org roles, and a store keeper
 * whose role had the permission taken off does not.
 */
import { afterAll, afterEach, describe, expect, mock, test } from 'bun:test';
import { createElement } from 'react';
import { cleanup, render } from '@testing-library/react';
import { OrgRole } from '@tornotron/echno-core/employee/types';
import type { CurrentUserAccess } from '@tornotron/echno-core/access/types';
import * as realEmployeeHooks from '@tornotron/echno-core/employee/hooks';
import * as realAccessHooks from '@tornotron/echno-core/access/hooks';

const originals = {
  employee: { ...realEmployeeHooks },
  access: { ...realAccessHooks },
};

let orgRoles: string[] = [];
let access: CurrentUserAccess | undefined;

mock.module('@tornotron/echno-core/employee/hooks', () => ({
  ...realEmployeeHooks,
  useEmployeeRoles: () => ({
    orgRoles,
    isLoading: false,
    error: null,
    employee: undefined,
  }),
}));
mock.module('@tornotron/echno-core/access/hooks', () => ({
  ...realAccessHooks,
  useCurrentUserAccess: () => ({
    access,
    isLoading: false,
    can: () => false,
    error: null,
  }),
}));

const { StockAdjustmentList } = await import('./stock-adjustment-list');

function grants(...permissions: string[]): CurrentUserAccess {
  return {
    organizationId: 1,
    employeeId: 7,
    grants: Object.fromEntries(permissions.map((p) => [p, ['ALL' as const]])),
    projectGrants: {},
  };
}

const noop = () => {};

function emptyList() {
  return render(
    createElement(StockAdjustmentList, {
      paginated: [],
      filteredCount: 0,
      startIndex: 0,
      itemsPerPage: 10,
      onItemsPerPageChange: noop,
      currentPage: 1,
      totalPages: 1,
      onPageChange: noop,
      hasActiveFilters: false,
      searchValue: '',
      onSearchChange: noop,
      typeFilter: 'all',
      onTypeChange: noop,
      statusFilter: 'all',
      onStatusChange: noop,
      reasonFilter: 'all',
      onReasonChange: noop,
      onClearFilters: noop,
    })
  );
}

afterEach(() => {
  cleanup();
  orgRoles = [];
  access = undefined;
});

afterAll(() => {
  mock.module('@tornotron/echno-core/employee/hooks', () => originals.employee);
  mock.module('@tornotron/echno-core/access/hooks', () => originals.access);
});

describe('stock adjustment list: create follows the access matrix', () => {
  test('a custom role holding inventory:create, with no old org role, is offered it', () => {
    orgRoles = [OrgRole.LABORER];
    access = grants('inventory:read', 'inventory:create');
    expect(emptyList().queryByText('Create Adjustment')).not.toBeNull();
  });

  test('a store keeper whose role lost inventory:create is not', () => {
    orgRoles = [OrgRole.STORE_KEEPER];
    access = grants('inventory:read');
    expect(emptyList().queryByText('Create Adjustment')).toBeNull();
  });

  test('a store keeper with the starting grants still is', () => {
    orgRoles = [OrgRole.STORE_KEEPER];
    access = grants('inventory:read', 'inventory:create', 'inventory:edit');
    expect(emptyList().queryByText('Create Adjustment')).not.toBeNull();
  });
});
