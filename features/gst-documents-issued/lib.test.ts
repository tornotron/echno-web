import { describe, expect, test } from 'bun:test';
import {
  DocumentsIssuedSeries,
  type DocumentsIssuedRow,
} from '@tornotron/echno-core/finance/types';
import { csvBlob } from '@/lib/utils/csv-utils';
import {
  documentsIssuedCsvRows,
  documentsIssuedFilename,
  documentsIssuedRangeError,
  documentsIssuedTotals,
  previousMonthRange,
} from './lib';

function row(over: Partial<DocumentsIssuedRow> = {}): DocumentsIssuedRow {
  return {
    series: DocumentsIssuedSeries.INVOICE,
    seriesLabel: 'Customer invoices',
    numberShape: 'SCH/NNNN/YYYY',
    firstNumber: 'SCH/0001/2027',
    lastNumber: 'SCH/0004/2027',
    totalIssued: 4,
    cancelledCount: 1,
    draftCount: 0,
    netIssued: 3,
    excludedLinkedCount: 0,
    ...over,
  };
}

describe('previousMonthRange', () => {
  test('is the whole calendar month before today', () => {
    expect(previousMonthRange(new Date(2027, 2, 15))).toEqual({
      from: '2027-02-01',
      to: '2027-02-28',
    });
  });

  test('in January it is December of the year before', () => {
    expect(previousMonthRange(new Date(2027, 0, 3))).toEqual({
      from: '2026-12-01',
      to: '2026-12-31',
    });
  });
});

describe('documentsIssuedRangeError', () => {
  test('needs both dates, start not after end', () => {
    expect(documentsIssuedRangeError('', '2027-01-31')).toBeDefined();
    expect(documentsIssuedRangeError('2027-02-01', '2027-01-31')).toBeDefined();
    expect(
      documentsIssuedRangeError('2027-01-31', '2027-01-31')
    ).toBeUndefined();
  });
});

describe('the CSV', () => {
  const report = {
    fromDate: '2027-01-01',
    toDate: '2027-01-31',
    rows: [
      row(),
      row({
        series: DocumentsIssuedSeries.CONSTRUCTION_INVOICE,
        seriesLabel: 'Construction invoices (sales and service)',
        numberShape: 'SCH/CNNNN/YYYY',
        firstNumber: 'SCH/C0001/2027',
        lastNumber: 'SCH/C0002/2027',
        totalIssued: 2,
        cancelledCount: 0,
        draftCount: 1,
        netIssued: 2,
      }),
    ],
  };

  test('has a header and one line per row, the numbers as written', () => {
    const rows = documentsIssuedCsvRows(report);
    expect(rows[0]).toContain('From number');
    expect(rows).toHaveLength(3);
    expect(rows[1]).toEqual([
      'Customer invoices',
      'SCH/NNNN/YYYY',
      'SCH/0001/2027',
      'SCH/0004/2027',
      '4',
      '1',
      '3',
      '0',
      '0',
    ]);
    expect(rows[2][7]).toBe('1');
    expect(rows[0][8]).toBe('Raised from construction invoices (not counted)');
  });

  test('goes out with the BOM, and a number opening with a formula sign is neutralised', async () => {
    const hostile = documentsIssuedCsvRows({
      rows: [row({ firstNumber: '=HYPERLINK("x")' })],
    });
    const bytes = new Uint8Array(await csvBlob(hostile).arrayBuffer());
    // The UTF-8 encoding of U+FEFF.
    expect([bytes[0], bytes[1], bytes[2]]).toEqual([239, 187, 191]);
    const text = new TextDecoder().decode(bytes);
    expect(text).toContain(`"'=HYPERLINK(""x"")"`);
  });

  test('is named for its range', () => {
    expect(documentsIssuedFilename('2027-01-01', '2027-01-31')).toBe(
      'gst-documents-issued-2027-01-01-to-2027-01-31.csv'
    );
  });

  test('totals add every row', () => {
    expect(documentsIssuedTotals(report.rows)).toEqual({
      totalIssued: 6,
      cancelledCount: 1,
      netIssued: 5,
      draftCount: 1,
      excludedLinkedCount: 0,
    });
  });
});
