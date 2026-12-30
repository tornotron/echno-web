import { describe, expect, test } from 'bun:test';
import type {
  BulkMemberInvitationPreview,
  BulkMemberInvitationResult,
} from '@tornotron/echno-core/member-invitations/types';
import { csvBlob } from '@/lib/utils/csv-utils';
import {
  errorReport,
  errorReportFileName,
  previewErrorRows,
  resultErrorRows,
} from './bulk-invitation-error-report';

const PREVIEW: BulkMemberInvitationPreview = {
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
      phone: 'call me',
      status: 'INVALID',
      errors: ['Name is empty.', 'Phone "call me" is not a phone number.'],
    },
    {
      rowNumber: 4,
      name: 'Asha, "AK"',
      email: 'asha@example.com',
      status: 'ALREADY_INVITED',
      errors: ['Already has an open invitation to this organization.'],
    },
    {
      rowNumber: 5,
      name: 'Meera',
      email: 'meera@example.com',
      designation: 'Planner',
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

const RESULT: BulkMemberInvitationResult = {
  rows: [
    { rowNumber: 2, email: 'ravi@example.com', outcome: 'SENT', errors: [] },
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

describe('bulk invitation error report', () => {
  test('the preview report lists only the rows that are not ready, with every column', () => {
    expect(previewErrorRows(PREVIEW)).toEqual([
      [
        '3',
        '',
        'noname@example.com',
        '',
        'call me',
        'Fix in the sheet',
        'Name is empty.; Phone "call me" is not a phone number.',
      ],
      [
        '4',
        'Asha, "AK"',
        'asha@example.com',
        '',
        '',
        'Already invited',
        'Already has an open invitation to this organization.',
      ],
    ]);
  });

  test('the result report lists every row not sent, held back or failed, in sheet order', () => {
    const rows = resultErrorRows(PREVIEW, RESULT);

    expect(rows.map((row) => row[0])).toEqual(['3', '4', '5']);
    expect(rows[2]).toEqual([
      '5',
      'Meera',
      'meera@example.com',
      'Planner',
      '',
      'Failed',
      'The invitation could not be recorded. Try this row again.',
    ]);
  });

  test('a row reported by the confirm is not listed twice', () => {
    const rows = resultErrorRows(PREVIEW, {
      ...RESULT,
      rows: [
        ...RESULT.rows,
        {
          rowNumber: 4,
          email: 'asha@example.com',
          outcome: 'ALREADY_INVITED',
          errors: ['Already has an open invitation to this organization.'],
        },
      ],
    });
    expect(rows.filter((row) => row[0] === '4')).toHaveLength(1);
  });

  test('a result with everything sent and nothing held back has no rows', () => {
    const allReady = {
      ...PREVIEW,
      rows: PREVIEW.rows.filter((row) => row.status === 'READY'),
    };
    expect(
      resultErrorRows(allReady, {
        ...RESULT,
        rows: [RESULT.rows[0]],
        failedCount: 0,
      })
    ).toEqual([]);
  });

  test('the file is a CSV with a BOM, a header, quoted fields and no live formula', async () => {
    const text = await csvBlob(
      errorReport([
        ...previewErrorRows(PREVIEW),
        [
          '6',
          '=HYPERLINK("x")',
          'x@example.com',
          '',
          '',
          'Failed',
          'line\nbreak',
        ],
      ])
    ).text();
    const bytes = new Uint8Array(await csvBlob(errorReport([])).arrayBuffer());

    // The UTF-8 byte order mark, EF BB BF.
    expect(bytes.subarray(0, 3).join(' ')).toBe('239 187 191');
    const lines = text.replace(/^\uFEFF/, '').split('\n');
    expect(lines[0]).toBe(
      '"Row","Name","Email","Designation","Phone","Status","Reason"'
    );
    expect(text).toContain('"Asha, ""AK"""');
    expect(text).toContain('"\'=HYPERLINK(""x"")"');
    expect(text).toContain('"line\nbreak"');
  });

  test('the file is named after the uploaded one', () => {
    expect(errorReportFileName('site team.xlsx')).toBe('site team-errors.csv');
    expect(errorReportFileName('people.v2.csv')).toBe('people.v2-errors.csv');
    expect(errorReportFileName(null)).toBe('invitations-errors.csv');
  });
});
