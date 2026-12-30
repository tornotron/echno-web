import {
  afterAll,
  afterEach,
  beforeEach,
  describe,
  expect,
  mock,
  test,
} from 'bun:test';
import { createElement } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import * as realOrgHooks from '@tornotron/echno-core/organization/hooks';
import { ApiError } from '@/lib/api/api-client';
import * as realUseCan from '@/hooks/use-can';
import * as realToast from '@/lib/styles/toast-styles';

/**
 * The document numbering section. Pinned: an org admin sees the stored
 * prefix and month flag, the preview follows the draft by the backend's
 * rules (GST invoices never carry the month), a prefix the backend would
 * refuse is explained beside the field and cannot be saved, a save sends both
 * values, the backend's refusal reaches a toast, someone who may read but not
 * change sees it read-only, and anyone else sees nothing at all.
 */

const granted = new Set<string>();
let stored:
  | {
      organizationId: number;
      prefix: string;
      includeMonth: boolean;
      exampleNumber: string;
      exampleInvoiceNumber: string;
    }
  | undefined;
let saveFailure: Error | undefined;
const setCalls: Array<{
  id: number;
  data: { prefix: string; includeMonth: boolean };
}> = [];
const toasts: { success: string[]; error: string[] } = {
  success: [],
  error: [],
};

const savedUseCan = { ...realUseCan };
const savedOrgHooks = { ...realOrgHooks };
const savedToast = { ...realToast };
afterAll(() => {
  mock.module('@/hooks/use-can', () => savedUseCan);
  mock.module('@tornotron/echno-core/organization/hooks', () => savedOrgHooks);
  mock.module('@/lib/styles/toast-styles', () => savedToast);
});
mock.module('@/hooks/use-can', () => ({
  useCan: (config: { matrixPermission?: string }) => ({
    allowed: granted.has(config.matrixPermission ?? ''),
    isLoading: false,
  }),
}));

mock.module('@tornotron/echno-core/organization/hooks', () => ({
  ...realOrgHooks,
  useDocumentNumbering: () => ({
    data: stored,
    isPending: false,
    isSuccess: !!stored,
    isError: false,
    error: undefined,
  }),
  useSetDocumentNumbering: () => ({
    isPending: false,
    mutateAsync: (args: {
      id: number;
      data: { prefix: string; includeMonth: boolean };
    }) => {
      setCalls.push(args);
      return saveFailure
        ? Promise.reject(saveFailure)
        : Promise.resolve({ organizationId: args.id, ...args.data });
    },
  }),
}));

mock.module('@/lib/styles/toast-styles', () => ({
  toast: {
    success: (message: string) => toasts.success.push(message),
    error: (message: string) => toasts.error.push(message),
  },
}));

const { DocumentNumberingSetting } =
  await import('./document-numbering-setting');

function renderSetting() {
  const client = new QueryClient();
  return render(
    createElement(
      QueryClientProvider,
      { client },
      createElement(DocumentNumberingSetting, {
        organizationId: 7,
        today: new Date(2027, 2, 15),
      })
    )
  );
}

const prefixInput = () =>
  document.querySelector('#document-number-prefix') as HTMLInputElement;
const monthSwitch = () =>
  document.querySelector(
    '[aria-label="Include the month in document numbers"]'
  ) as HTMLButtonElement;
const preview = () =>
  document.querySelector('[data-testid="document-number-preview"]')!
    .textContent ?? '';
const button = (name: string) =>
  [...document.querySelectorAll('button')].find(
    (b) => b.textContent === name
  ) as HTMLButtonElement | undefined;

beforeEach(() => {
  granted.clear();
  granted.add('org-admin:read');
  granted.add('org-admin:edit');
  stored = {
    organizationId: 7,
    prefix: 'SCH',
    includeMonth: false,
    exampleNumber: 'SCH-PO-0042/2027',
    exampleInvoiceNumber: 'SCH/0123/2027',
  };
  saveFailure = undefined;
  setCalls.length = 0;
  toasts.success.length = 0;
  toasts.error.length = 0;
});

afterEach(() => cleanup());

describe('DocumentNumberingSetting', () => {
  test('shows the stored settings and a preview for each series', () => {
    renderSetting();
    expect(prefixInput().value).toBe('SCH');
    expect(preview()).toContain('SCH-PO-0042/2027');
    expect(preview()).toContain('SCH/0123/2027');
    expect(preview()).toContain('SCH/C0123/2027');
    expect(document.body.textContent).toContain('new documents');
  });

  test('the preview follows the draft, and GST invoices never carry the month', () => {
    renderSetting();
    fireEvent.change(prefixInput(), { target: { value: 'abc' } });
    fireEvent.click(monthSwitch());
    expect(prefixInput().value).toBe('ABC');
    expect(preview()).toContain('ABC-PO-0042/03/2027');
    expect(preview()).toContain('ABC/0123/2027');
    expect(preview()).not.toContain('ABC/03/');
  });

  test('a prefix the backend would refuse is explained and cannot be saved', () => {
    renderSetting();
    fireEvent.change(prefixInput(), { target: { value: 'S' } });
    expect(document.body.textContent).toContain('at least 2');
    expect(button('Save')!.disabled).toBe(true);
    fireEvent.change(prefixInput(), { target: { value: 'S-H' } });
    expect(document.body.textContent).toContain('uppercase letters');
    expect(button('Save')!.disabled).toBe(true);
    expect(prefixInput().maxLength).toBe(5);
  });

  test('saving sends the prefix and the month flag', async () => {
    renderSetting();
    fireEvent.change(prefixInput(), { target: { value: 'ABC' } });
    await act(async () => {
      fireEvent.click(button('Save')!);
    });
    expect(setCalls).toEqual([
      { id: 7, data: { prefix: 'ABC', includeMonth: false } },
    ]);
    expect(toasts.success).toHaveLength(1);
  });

  test("the backend's refusal is shown in a toast", async () => {
    saveFailure = new ApiError('The prefix ABC is already taken', 409);
    renderSetting();
    fireEvent.change(prefixInput(), { target: { value: 'ABC' } });
    await act(async () => {
      fireEvent.click(button('Save')!);
    });
    expect(toasts.error).toEqual(['The prefix ABC is already taken']);
  });

  test('someone who may read but not change sees it read-only', () => {
    granted.delete('org-admin:edit');
    renderSetting();
    expect(prefixInput().disabled).toBe(true);
    expect(monthSwitch().disabled).toBe(true);
    expect(button('Save')).toBeUndefined();
  });

  test('anyone without org-admin read sees nothing', () => {
    granted.clear();
    renderSetting();
    expect(
      document.querySelector('[data-testid="document-numbering-setting"]')
    ).toBeNull();
    expect(document.body.textContent).not.toContain('Document Numbers');
  });
});
