/**
 * The Excel import of invitations. Pinned: the sheet is read and shown row by
 * row before anything is sent, with each problem beside its row; only the
 * ready rows are sent, with the Employee role and the sender as manager by
 * default; a file the backend could not use sends nothing; the result shows
 * every row's outcome; the chosen file's name goes with the confirm; both
 * steps offer a CSV of the rows not sent; and the dialog opens on the recent
 * imports. Every module replaced here is put back when the
 * file ends, because `mock.module` is process-wide.
 *
 * Assertions are on strings, counts and booleans, never on a rendered node: an
 * assertion that fails while printing a Radix node hangs the reporter.
 */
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
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import * as realEmployeeHooks from '@tornotron/echno-core/employee/hooks';
import * as realInvitationHooks from '@tornotron/echno-core/member-invitations/hooks';
import * as realToastStyles from '@/lib/styles/toast-styles';
import * as realDownload from '@/lib/utils/download';
import type {
  BulkMemberInvitationPreview,
  BulkMemberInvitationRequest,
  BulkMemberInvitationResult,
} from '@tornotron/echno-core/member-invitations/types';

// Copied now: a namespace object is live, so a mocked module reads as the mock.
const originals = {
  employee: { ...realEmployeeHooks },
  invitation: { ...realInvitationHooks },
  toast: { ...realToastStyles },
  download: { ...realDownload },
};

const downloads: { blob: Blob; name: string }[] = [];

let previewAnswer: BulkMemberInvitationPreview;
let resultAnswer: BulkMemberInvitationResult;
const previewed: Blob[] = [];
const sent: BulkMemberInvitationRequest[] = [];

mock.module('@tornotron/echno-core/employee/hooks', () => ({
  ...originals.employee,
  useManagers: () => ({ data: [], isLoading: false }),
  useEmployeeLookup: () => ({ data: [{ id: 1, status: 'active' }] }),
}));
mock.module('@tornotron/echno-core/member-invitations/hooks', () => ({
  ...originals.invitation,
  useBulkMemberInvitationImports: () => ({
    data: {
      content: [
        {
          id: 'b-1',
          uploadedAt: new Date('2026-12-29T10:00:00Z'),
          uploadedByUserId: 7,
          uploadedByName: 'Asha Menon',
          fileName: 'site team.xlsx',
          totalRows: 45,
          sentCount: 42,
          failedCount: 1,
          skippedCount: 2,
          status: 'PARTIAL',
        },
      ],
      number: 0,
      size: 5,
      totalElements: 1,
      totalPages: 1,
      hasMore: false,
    },
    isLoading: false,
    isError: false,
  }),
  useMemberInvitationAssignableRoles: () => ({
    data: [
      {
        id: 'r-site',
        slug: 'site-engineer',
        name: 'Site Engineer',
        organizationWideOnly: true,
      },
    ],
    isLoading: false,
    isError: false,
  }),
  usePreviewBulkMemberInvitations: () => ({
    isPending: false,
    reset: () => {},
    mutate: (
      file: Blob,
      options?: { onSuccess?: (p: BulkMemberInvitationPreview) => unknown }
    ) => {
      previewed.push(file);
      options?.onSuccess?.(previewAnswer);
    },
  }),
  useInviteBulkMemberInvitations: () => ({
    isPending: false,
    reset: () => {},
    mutate: (
      request: BulkMemberInvitationRequest,
      options?: { onSuccess?: (r: BulkMemberInvitationResult) => unknown }
    ) => {
      sent.push(request);
      options?.onSuccess?.(resultAnswer);
    },
  }),
}));
mock.module('@/lib/styles/toast-styles', () => ({
  toast: { success: () => {}, error: () => {} },
}));
mock.module('@/lib/utils/download', () => ({
  triggerBlobDownload: (blob: Blob, name: string) => {
    downloads.push({ blob, name });
  },
}));

const { BulkInvitationDialog } = await import('./bulk-invitation-dialog');

afterAll(() => {
  mock.module('@tornotron/echno-core/employee/hooks', () => originals.employee);
  mock.module(
    '@tornotron/echno-core/member-invitations/hooks',
    () => originals.invitation
  );
  mock.module('@/lib/styles/toast-styles', () => originals.toast);
  mock.module('@/lib/utils/download', () => originals.download);
});

const PREVIEW: BulkMemberInvitationPreview = {
  sheetName: 'Employees',
  rows: [
    {
      rowNumber: 2,
      name: 'Ravi Kumar',
      email: 'ravi@example.com',
      designation: 'Site Engineer',
      phone: '+919847012345',
      status: 'READY',
      errors: [],
    },
    {
      rowNumber: 3,
      email: 'noname@example.com',
      status: 'INVALID',
      errors: ['Name is empty.'],
    },
    {
      rowNumber: 4,
      name: 'Asha',
      email: 'asha@example.com',
      status: 'ALREADY_INVITED',
      errors: ['Already has an open invitation to this organization.'],
    },
    {
      rowNumber: 5,
      name: 'Meera',
      email: 'meera@example.com',
      status: 'READY',
      errors: [],
    },
  ],
  fileErrors: [],
  readyCount: 2,
  invalidCount: 1,
  skippedCount: 1,
  maxRows: 500,
};

function open() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    createElement(
      QueryClientProvider,
      { client },
      createElement(BulkInvitationDialog, {
        open: true,
        onOpenChange: () => {},
      })
    )
  );
  return within(document.body);
}

function choose(screen: ReturnType<typeof open>) {
  fireEvent.change(screen.getByLabelText('Excel or CSV file'), {
    target: { files: [new File(['x'], 'people.xlsx')] },
  });
}

function sendButton(screen: ReturnType<typeof open>) {
  return screen.getByTestId('bulk-invitation-send') as HTMLButtonElement;
}

beforeEach(() => {
  previewAnswer = PREVIEW;
  resultAnswer = {
    rows: [
      {
        rowNumber: 2,
        email: 'ravi@example.com',
        outcome: 'SENT',
        invitationId: 'i-1',
        errors: [],
      },
      {
        rowNumber: 5,
        email: 'meera@example.com',
        outcome: 'FAILED',
        errors: ['The invitation could not be recorded. Try this row again.'],
      },
    ],
    sentCount: 1,
    skippedCount: 0,
    failedCount: 1,
  };
  previewed.length = 0;
  sent.length = 0;
  downloads.length = 0;
});
afterEach(cleanup);

describe('BulkInvitationDialog', () => {
  test('nothing can be sent before a file is read', () => {
    const screen = open();

    expect(sendButton(screen).disabled).toBe(true);
    expect(sendButton(screen).textContent).toContain('Nothing to send');
  });

  test('the preview shows every row with its problem and counts only the ready ones', () => {
    const screen = open();
    choose(screen);

    expect(previewed.length).toBe(1);
    expect(
      screen.getByTestId('bulk-invitation-preview-summary').textContent
    ).toContain('2 ready, 1 with problems, 1 skipped');
    expect(screen.getByTestId('bulk-row-3').textContent).toContain(
      'Name is empty.'
    );
    expect(screen.getByTestId('bulk-row-3').textContent).toContain(
      'Fix in the sheet'
    );
    expect(screen.getByTestId('bulk-row-4').textContent).toContain(
      'Already invited'
    );
    expect(screen.getByTestId('bulk-row-2').textContent).toContain(
      'ravi@example.com'
    );
    expect(sendButton(screen).disabled).toBe(false);
    expect(sendButton(screen).textContent).toContain('Send 2 invitations');
  });

  test('confirming sends only the ready rows, as Employee with the sender as manager', () => {
    const screen = open();
    choose(screen);
    fireEvent.click(sendButton(screen));

    expect(sent.length).toBe(1);
    expect(sent[0].roleId).toBeUndefined();
    expect(sent[0].managerId).toBeUndefined();
    expect(sent[0].rows.map((row) => row.rowNumber)).toEqual([2, 5]);
    expect(sent[0].rows[0]).toEqual({
      rowNumber: 2,
      name: 'Ravi Kumar',
      email: 'ravi@example.com',
      designation: 'Site Engineer',
      phone: '+919847012345',
    });
  });

  test('the result shows what happened to every row', () => {
    const screen = open();
    choose(screen);
    fireEvent.click(sendButton(screen));

    expect(
      screen.getByTestId('bulk-invitation-result-summary').textContent
    ).toContain('1 sent');
    expect(
      screen.getByTestId('bulk-invitation-result-summary').textContent
    ).toContain('1 failed');
    expect(screen.getByTestId('bulk-result-2').textContent).toContain('Sent');
    expect(screen.getByTestId('bulk-result-5').textContent).toContain(
      'Try this row again.'
    );
    expect(screen.queryByTestId('bulk-invitation-send')).toBeNull();
  });

  test('a file the backend could not use shows why and sends nothing', () => {
    previewAnswer = {
      rows: [],
      fileErrors: [
        'The sheet lists more than 500 people. Split it into files of 500 or fewer.',
      ],
      readyCount: 0,
      invalidCount: 0,
      skippedCount: 0,
      maxRows: 500,
    };
    const screen = open();
    choose(screen);

    expect(
      screen.getByTestId('bulk-invitation-file-errors').textContent
    ).toContain('more than 500 people');
    expect(sendButton(screen).disabled).toBe(true);
    fireEvent.click(sendButton(screen));
    expect(sent.length).toBe(0);
  });

  test('the dialog opens on the recent imports, and they make way for the preview', () => {
    const screen = open();

    const recent = screen.getByTestId('bulk-invitation-recent-imports');
    expect(recent.textContent).toContain('Recent imports');
    expect(screen.getByTestId('bulk-import-b-1').textContent).toContain(
      'site team.xlsx'
    );
    expect(screen.getByTestId('bulk-import-b-1').textContent).toContain(
      'Asha Menon'
    );

    choose(screen);
    expect(screen.queryByTestId('bulk-invitation-recent-imports')).toBeNull();
  });

  test('the confirm carries the chosen file name', () => {
    const screen = open();
    choose(screen);
    fireEvent.click(sendButton(screen));

    expect(sent[0].fileName).toBe('people.xlsx');
  });

  test('the preview offers a report of the rows that are not ready', async () => {
    const screen = open();
    expect(screen.queryByTestId('bulk-invitation-error-report')).toBeNull();
    choose(screen);
    fireEvent.click(screen.getByTestId('bulk-invitation-error-report'));

    expect(downloads.length).toBe(1);
    expect(downloads[0].name).toBe('people-errors.csv');
    const text = await downloads[0].blob.text();
    const lines = text.replace(/^\uFEFF/, '').split('\n');
    expect(lines.length).toBe(3);
    expect(lines[1]).toContain('"3"');
    expect(lines[1]).toContain('Name is empty.');
    expect(lines[2]).toContain('"4"');
  });

  test('the result offers a report of every row not sent', async () => {
    const screen = open();
    choose(screen);
    fireEvent.click(sendButton(screen));
    fireEvent.click(screen.getByTestId('bulk-invitation-error-report'));

    const text = await downloads[0].blob.text();
    const rows = text
      .replace(/^\uFEFF/, '')
      .split('\n')
      .slice(1)
      .map((line) => line.split(',')[0]);
    expect(rows).toEqual(['"3"', '"4"', '"5"']);
    expect(text).toContain('Try this row again.');
  });

  test('a preview with every row ready offers no report', () => {
    previewAnswer = {
      ...PREVIEW,
      rows: PREVIEW.rows.filter((row) => row.status === 'READY'),
      invalidCount: 0,
      skippedCount: 0,
    };
    const screen = open();
    choose(screen);

    expect(screen.queryByTestId('bulk-invitation-error-report')).toBeNull();
  });
});
