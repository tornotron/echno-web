/**
 * Helpers for the GST documents-issued page (GSTR-1 Table 13): the default
 * filing period, the date range check, and the CSV the accountant files from.
 */
import type {
  DocumentsIssuedReport,
  DocumentsIssuedRow,
} from '@tornotron/echno-core/finance/types';
import type { CsvRows } from '@/lib/utils/csv-utils';

/** `YYYY-MM-DD` for a local date. */
function isoDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/**
 * The calendar month before `today`, the period a monthly GSTR-1 is filed
 * for, as the page's starting range.
 */
export function previousMonthRange(today: Date): { from: string; to: string } {
  const first = new Date(today.getFullYear(), today.getMonth() - 1, 1);
  const last = new Date(today.getFullYear(), today.getMonth(), 0);
  return { from: isoDate(first), to: isoDate(last) };
}

/**
 * Why the range cannot be asked for, or undefined when it can. The server
 * refuses a missing date or a start after the end with a 400; saying so
 * beside the fields is clearer than an error.
 */
export function documentsIssuedRangeError(
  from: string,
  to: string
): string | undefined {
  if (!from || !to) return 'Choose both a start and an end date.';
  if (from > to) return 'The start date is after the end date.';
  return undefined;
}

/** The CSV header, in the order of the GSTR-1 Table 13 columns plus our own. */
export const DOCUMENTS_ISSUED_CSV_HEADER = [
  'Series',
  'Number shape',
  'From number',
  'To number',
  'Total number',
  'Cancelled',
  'Net issued',
  'Not yet issued (drafts)',
  'Raised from construction invoices (not counted)',
] as const;

/** One CSV line for a row. */
function csvLine(row: DocumentsIssuedRow): string[] {
  return [
    row.seriesLabel,
    row.numberShape,
    row.firstNumber,
    row.lastNumber,
    String(row.totalIssued),
    String(row.cancelledCount),
    String(row.netIssued),
    String(row.draftCount),
    String(row.excludedLinkedCount),
  ];
}

/** The summary as a CSV grid, header first. */
export function documentsIssuedCsvRows(report: DocumentsIssuedReport): CsvRows {
  return [
    [...DOCUMENTS_ISSUED_CSV_HEADER],
    ...report.rows.map((row) => csvLine(row)),
  ];
}

/** The file name offered for a range's CSV. */
export function documentsIssuedFilename(from: string, to: string): string {
  return `gst-documents-issued-${from}-to-${to}.csv`;
}

/** Totals across every row, for the table's footer. */
export function documentsIssuedTotals(rows: readonly DocumentsIssuedRow[]): {
  totalIssued: number;
  cancelledCount: number;
  netIssued: number;
  draftCount: number;
  excludedLinkedCount: number;
} {
  const totals = {
    totalIssued: 0,
    cancelledCount: 0,
    netIssued: 0,
    draftCount: 0,
    excludedLinkedCount: 0,
  };
  for (const row of rows) {
    totals.totalIssued += row.totalIssued;
    totals.cancelledCount += row.cancelledCount;
    totals.netIssued += row.netIssued;
    totals.draftCount += row.draftCount;
    totals.excludedLinkedCount += row.excludedLinkedCount;
  }
  return totals;
}
