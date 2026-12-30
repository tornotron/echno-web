/**
 * The error report of a bulk invitation import: a CSV of the rows that were
 * not ready (after the preview) or not sent (after the confirm), each with the
 * data read from the sheet, its status and the reason. Built in the browser
 * from the responses already in hand, so it needs no endpoint of its own.
 */
import type {
  BulkMemberInvitationOutcome,
  BulkMemberInvitationPreview,
  BulkMemberInvitationPreviewRow,
  BulkMemberInvitationResult,
  BulkMemberInvitationRowStatus,
} from '@tornotron/echno-core/member-invitations/types';
import type { CsvRows } from '@/lib/utils/csv-utils';

export const ERROR_REPORT_HEADER = [
  'Row',
  'Name',
  'Email',
  'Designation',
  'Phone',
  'Status',
  'Reason',
] as const;

export const ROW_STATUS_LABELS: Record<BulkMemberInvitationRowStatus, string> =
  {
    READY: 'Ready',
    INVALID: 'Fix in the sheet',
    ALREADY_MEMBER: 'Already an employee',
    ALREADY_INVITED: 'Already invited',
    UNKNOWN: 'Will not be sent',
  };

export const OUTCOME_LABELS: Record<BulkMemberInvitationOutcome, string> = {
  SENT: 'Sent',
  ALREADY_MEMBER: 'Already an employee',
  ALREADY_INVITED: 'Already invited',
  FAILED: 'Failed',
  UNKNOWN: 'Unknown',
};

function line(
  row: Pick<
    BulkMemberInvitationPreviewRow,
    'rowNumber' | 'name' | 'email' | 'designation' | 'phone'
  >,
  status: string,
  errors: readonly string[]
): string[] {
  return [
    String(row.rowNumber),
    row.name ?? '',
    row.email ?? '',
    row.designation ?? '',
    row.phone ?? '',
    status,
    errors.join('; '),
  ];
}

/** The preview's rows that a confirm would not send. */
export function previewErrorRows(
  preview: BulkMemberInvitationPreview
): string[][] {
  return preview.rows
    .filter((row) => row.status !== 'READY')
    .map((row) => line(row, ROW_STATUS_LABELS[row.status], row.errors));
}

/**
 * Every row of the sheet that was not sent: the ones the preview held back
 * (they were never part of the confirm) and the ones the confirm did not send,
 * in sheet order. The confirm answers with the row number and email only, so
 * the rest of each row comes from the preview.
 */
export function resultErrorRows(
  preview: BulkMemberInvitationPreview | null,
  result: BulkMemberInvitationResult
): string[][] {
  const read = new Map(
    (preview?.rows ?? []).map((row) => [row.rowNumber, row] as const)
  );
  const confirmed = new Set(result.rows.map((row) => row.rowNumber));
  const heldBack = (preview?.rows ?? [])
    .filter((row) => row.status !== 'READY' && !confirmed.has(row.rowNumber))
    .map((row) => ({
      rowNumber: row.rowNumber,
      cells: line(row, ROW_STATUS_LABELS[row.status], row.errors),
    }));
  const notSent = result.rows
    .filter((row) => row.outcome !== 'SENT')
    .map((row) => ({
      rowNumber: row.rowNumber,
      cells: line(
        {
          ...read.get(row.rowNumber),
          rowNumber: row.rowNumber,
          email: row.email ?? read.get(row.rowNumber)?.email,
        },
        OUTCOME_LABELS[row.outcome],
        row.errors
      ),
    }));
  return [...heldBack, ...notSent]
    .toSorted((a, b) => a.rowNumber - b.rowNumber)
    .map((row) => row.cells);
}

/** The report as a CSV grid, header first. */
export function errorReport(rows: string[][]): CsvRows {
  return [[...ERROR_REPORT_HEADER], ...rows];
}

/**
 * The report's file name, from the uploaded file's: `team.xlsx` gives
 * `team-errors.csv`.
 */
export function errorReportFileName(uploaded: string | null): string {
  const base = (uploaded ?? '').replace(/\.[^.]*$/, '').trim();
  return `${base || 'invitations'}-errors.csv`;
}
