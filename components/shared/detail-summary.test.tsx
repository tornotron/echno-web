/**
 * Detail screens fold their reference data into one closed strip and lead
 * with headline numbers (ClickUp "screen space"). These pin the two shared
 * pieces: the strip stays closed with its key facts inline, and a tile is a
 * link, a button or plain text depending on what it is given.
 */
import { afterEach, describe, expect, mock, test } from 'bun:test';
import { createElement, type ReactNode } from 'react';
import { cleanup, fireEvent, render } from '@testing-library/react';

mock.module('next/link', () => ({
  default: ({
    children,
    href,
    ...rest
  }: {
    children: ReactNode;
    href: string;
  }) => createElement('a', { href, ...rest }, children),
}));

const { DetailField, DetailFieldGrid, DetailSummary } =
  await import('./detail-summary');
const { StatTile, StatTileGrid } = await import('./stat-tiles');

afterEach(cleanup);

describe('DetailSummary', () => {
  test('is closed by default and lists only the facts that have a value', () => {
    const { getByTestId, getByText, queryByText } = render(
      <DetailSummary
        title="Expense details"
        facts={[
          { label: 'Vendor', value: 'Acme Steel' },
          { label: 'Reference', value: '' },
          { label: 'Approver', value: undefined },
        ]}
      >
        <DetailFieldGrid>
          <DetailField label="Notes">Paid in two parts</DetailField>
        </DetailFieldGrid>
      </DetailSummary>
    );
    const details = getByTestId('detail-summary') as HTMLDetailsElement;
    expect(details.open).toBe(false);
    expect(getByText('Expense details')).toBeTruthy();
    expect(getByText('Acme Steel')).toBeTruthy();
    expect(queryByText('Reference:')).toBeNull();
    expect(queryByText('Approver:')).toBeNull();
    // The full record is in the document, behind the closed strip.
    expect(getByText('Paid in two parts')).toBeTruthy();
  });

  test('can start open', () => {
    const { getByTestId } = render(
      <DetailSummary defaultOpen data-testid="open-strip">
        <span>body</span>
      </DetailSummary>
    );
    expect((getByTestId('open-strip') as HTMLDetailsElement).open).toBe(true);
  });
});

describe('StatTile', () => {
  test('renders a link when given an href', () => {
    const { getByRole } = render(
      <StatTile label="Defects" value={3} href="/defects?status=open" />
    );
    expect(getByRole('link').getAttribute('href')).toBe('/defects?status=open');
  });

  test('renders a button when given onClick, and calls it', () => {
    let clicked = 0;
    const { getByRole } = render(
      <StatTile label="Failed" value={2} onClick={() => (clicked += 1)} />
    );
    fireEvent.click(getByRole('button'));
    expect(clicked).toBe(1);
  });

  test('renders plain text otherwise', () => {
    const { queryByRole, getByText, getByTestId } = render(
      <StatTileGrid>
        <StatTile label="Evidence" value={12} hint="photos attached" />
      </StatTileGrid>
    );
    expect(queryByRole('link')).toBeNull();
    expect(queryByRole('button')).toBeNull();
    expect(getByText('12')).toBeTruthy();
    expect(getByText('photos attached')).toBeTruthy();
    expect(getByTestId('stat-tiles')).toBeTruthy();
  });
});
