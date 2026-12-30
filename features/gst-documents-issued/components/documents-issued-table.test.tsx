/**
 * The table shows each series and number shape with its first and last
 * number and counts, totals them, shows the drafts column only when there
 * are drafts, and says so when the period has nothing in it.
 */
import { afterEach, describe, expect, test } from 'bun:test';
import { cleanup, render } from '@testing-library/react';
import {
  DocumentsIssuedSeries,
  type DocumentsIssuedRow,
} from '@tornotron/echno-core/finance/types';
import { DocumentsIssuedTable } from './documents-issued-table';

afterEach(cleanup);

const invoices: DocumentsIssuedRow = {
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
};

describe('DocumentsIssuedTable', () => {
  test('lists the series with its range and counts', () => {
    const screen = render(<DocumentsIssuedTable rows={[invoices]} />);
    expect(screen.getByText('Customer invoices')).toBeTruthy();
    expect(screen.getByText('SCH/0001/2027')).toBeTruthy();
    expect(screen.getByText('SCH/0004/2027')).toBeTruthy();
    expect(screen.getByText('All series')).toBeTruthy();
    expect(screen.queryByText('Drafts')).toBeNull();
  });

  test('shows the drafts column when a row has drafts', () => {
    const screen = render(
      <DocumentsIssuedTable rows={[{ ...invoices, draftCount: 2 }]} />
    );
    expect(screen.getByText('Drafts')).toBeTruthy();
  });

  test('AR invoices raised from construction invoices show as not counted', () => {
    const screen = render(
      <DocumentsIssuedTable
        rows={[
          {
            ...invoices,
            firstNumber: '',
            lastNumber: '',
            totalIssued: 0,
            cancelledCount: 0,
            netIssued: 0,
            excludedLinkedCount: 1,
          },
        ]}
      />
    );
    expect(
      screen.getByText('Raised from construction invoices (not counted)')
    ).toBeTruthy();
    expect(screen.getAllByText('–')).toHaveLength(2);
  });

  test('the not-counted column stays hidden when nothing was left out', () => {
    const screen = render(<DocumentsIssuedTable rows={[invoices]} />);
    expect(
      screen.queryByText('Raised from construction invoices (not counted)')
    ).toBeNull();
  });

  test('an empty period says so', () => {
    const screen = render(<DocumentsIssuedTable rows={[]} />);
    expect(screen.getByText('No invoices dated in this period')).toBeTruthy();
  });
});
