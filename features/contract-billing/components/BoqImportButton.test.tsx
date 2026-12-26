/**
 * The contract's BOQ import: shown only when the organization has document
 * import and the user may upload and edit the BOQ across the organization, it opens a package for the contract's project with this contract as
 * the BOQ target and goes to the package. Every module replaced here is put
 * back when the file ends, because `mock.module` is process-wide.
 */
import { afterAll, afterEach, describe, expect, mock, test } from 'bun:test';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import * as realNavigation from 'next/navigation';
import * as realIngestHooks from '@tornotron/echno-core/document-ingestion/hooks';
import * as realAccessHooks from '@tornotron/echno-core/access/hooks';
import type { ContractBillingSummary } from '@tornotron/echno-core/contract-billing/types';
import * as realModuleIds from '@/hooks/use-enabled-module-ids';
import * as realToastStyles from '@/lib/styles/toast-styles';

const originals = {
  navigation: { ...realNavigation },
  ingest: { ...realIngestHooks },
  accessHooks: { ...realAccessHooks },
  moduleIds: { ...realModuleIds },
  toast: { ...realToastStyles },
};

let enabled: Set<string> | undefined = new Set(['document-ingestion']);
const MAY_IMPORT = {
  'document-ingestion:upload': ['ALL'],
  'progress-bills:edit': ['ALL'],
};
let granted: Record<string, string[]> = MAY_IMPORT;
let grantedOnProject: Record<number, Record<string, string[]>> = {};
const pushed: string[] = [];
const create = {
  mutateAsync: mock(async (_req: unknown) => ({ id: 'pkg-9' })),
  isPending: false,
};
const setTarget = {
  mutateAsync: mock(async (_req: unknown) => ({})),
  isPending: false,
};
const toastError = mock((..._args: unknown[]) => {});

mock.module('next/navigation', () => ({
  ...originals.navigation,
  useRouter: () => ({ push: (href: string) => pushed.push(href) }),
}));
mock.module('@tornotron/echno-core/document-ingestion/hooks', () => ({
  ...originals.ingest,
  useCreateIngestPackage: () => create,
  useSetBoqTarget: () => setTarget,
}));
mock.module('@tornotron/echno-core/access/hooks', () => ({
  ...originals.accessHooks,
  useCurrentUserAccess: () => ({
    access: {
      organizationId: 1,
      employeeId: 1,
      grants: granted,
      projectGrants: grantedOnProject,
    },
  }),
}));
mock.module('@/hooks/use-enabled-module-ids', () => ({
  ...originals.moduleIds,
  useEnabledModuleIds: () => ({ moduleIds: enabled }),
}));
mock.module('@/lib/styles/toast-styles', () => ({
  toast: { success: () => {}, error: toastError },
}));

const { BoqImportButton } = await import('./BoqImportButton');

afterAll(() => {
  mock.module('next/navigation', () => originals.navigation);
  mock.module(
    '@tornotron/echno-core/document-ingestion/hooks',
    () => originals.ingest
  );
  mock.module(
    '@tornotron/echno-core/access/hooks',
    () => originals.accessHooks
  );
  mock.module('@/hooks/use-enabled-module-ids', () => originals.moduleIds);
  mock.module('@/lib/styles/toast-styles', () => originals.toast);
});

afterEach(() => {
  cleanup();
  enabled = new Set(['document-ingestion']);
  granted = MAY_IMPORT;
  grantedOnProject = {};
  pushed.length = 0;
  create.mutateAsync.mockClear();
  setTarget.mutateAsync.mockClear();
  toastError.mockClear();
});

const contract = {
  subContractId: 31,
  contractRef: 'SC-031',
  contractName: 'Civil works',
  projectId: 7,
} as ContractBillingSummary;

describe('BoqImportButton', () => {
  test('opens a package for the contract project, targets this contract and goes to it', async () => {
    const screen = render(<BoqImportButton contract={contract} />);
    fireEvent.click(
      screen.getByRole('button', { name: 'Import from Excel or PDF' })
    );
    await waitFor(() => expect(pushed.length).toBe(1));
    expect(create.mutateAsync.mock.calls[0]?.[0]).toEqual({
      name: 'BOQ for SC-031 Civil works',
      projectId: 7,
      stage: 'AWARDED',
    });
    expect(setTarget.mutateAsync.mock.calls[0]?.[0]).toEqual({
      packageId: 'pkg-9',
      subContractId: 31,
    });
    expect(pushed[0]).toContain('pkg-9');
  });

  test('is not shown when the organization has no document import', () => {
    enabled = new Set();
    const screen = render(<BoqImportButton contract={contract} />);
    expect(screen.queryByRole('button')).toBeNull();
  });

  test('is not shown while the module list is unknown', () => {
    enabled = undefined;
    const screen = render(<BoqImportButton contract={contract} />);
    expect(screen.queryByRole('button')).toBeNull();
  });

  test('is not shown to a user who may not upload documents', () => {
    granted = { 'progress-bills:edit': ['ALL'] };
    const screen = render(<BoqImportButton contract={contract} />);
    expect(screen.queryByRole('button')).toBeNull();
  });

  test('is not shown when the BOQ edit is held on the project only', () => {
    // The accepted rows are written under an organization-wide check.
    granted = { 'document-ingestion:upload': ['ALL'] };
    grantedOnProject = { 7: { 'progress-bills:edit': ['ALL'] } };
    const screen = render(<BoqImportButton contract={contract} />);
    expect(screen.queryByRole('button')).toBeNull();
  });

  test('a refused start is told and does not navigate', async () => {
    setTarget.mutateAsync.mockImplementationOnce(async () => {
      throw new Error('The contract is not in the package project.');
    });
    const screen = render(<BoqImportButton contract={contract} />);
    fireEvent.click(
      screen.getByRole('button', { name: 'Import from Excel or PDF' })
    );
    await waitFor(() => expect(toastError).toHaveBeenCalled());
    expect(toastError.mock.calls[0]?.[0]).toBe('The import could not start');
    expect(pushed.length).toBe(0);
  });
});
