/**
 * The Excel WBS import: the sheet is read and shown row by row before
 * anything is written, a sheet with a problem cannot be imported, and a
 * clean one is imported with the same file.
 */
import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  cleanup,
  fireEvent,
  render,
  waitFor,
  within,
} from '@testing-library/react';
import { installMocks, resetMocks, toast, wbs } from '../test/mocks';

installMocks();

const { WbsImportDialog } = await import('./WbsImportDialog');

function open() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    createElement(
      QueryClientProvider,
      { client },
      createElement(WbsImportDialog, {
        projectId: 7,
        open: true,
        onOpenChange: () => {},
      })
    )
  );
  return within(document.body);
}

function choose(screen: ReturnType<typeof open>) {
  const file = new File(['x'], 'wbs.xlsx');
  fireEvent.change(screen.getByLabelText('Excel file'), {
    target: { files: [file] },
  });
  return file;
}

const row = (n: number, extra: Record<string, unknown> = {}) => ({
  rowNumber: n,
  wbsCode: `1.${n}`,
  title: `Element ${n}`,
  action: 'CREATE',
  errors: [],
  warnings: [],
  ...extra,
});

beforeEach(resetMocks);
afterEach(cleanup);

describe('WbsImportDialog', () => {
  test('a sheet with a problem is shown with the problem and cannot be imported', async () => {
    wbs.previewImport.mockImplementation(async () => ({
      sheetName: 'WBS',
      rows: [row(2), row(3, { errors: ['Row 3 has no Element.'] })],
      fileErrors: [],
      createCount: 1,
      updateCount: 0,
      unchangedCount: 0,
      errorCount: 1,
      applied: false,
    }));
    const screen = open();
    choose(screen);
    await waitFor(() =>
      expect(screen.getByText('Row 3 has no Element.')).toBeInTheDocument()
    );
    expect(screen.getByText('Element 2')).toBeInTheDocument();
    const button = screen.getByRole('button', {
      name: /Fix the problems to import/,
    });
    expect(button).toBeDisabled();
    expect(wbs.importSheet).not.toHaveBeenCalled();
  });

  test('a clean sheet is imported with the same file', async () => {
    const result = {
      rows: [row(2), row(3, { action: 'UNCHANGED' })],
      fileErrors: [],
      createCount: 1,
      updateCount: 0,
      unchangedCount: 1,
      errorCount: 0,
    };
    wbs.previewImport.mockImplementation(async () => ({
      ...result,
      applied: false,
    }));
    wbs.importSheet.mockImplementation(async () => ({
      ...result,
      applied: true,
    }));
    const screen = open();
    const file = choose(screen);
    const button = await screen.findByRole('button', { name: /Import 1 row/ });
    expect(screen.getByText('No change')).toBeInTheDocument();
    fireEvent.click(button);
    await waitFor(() => expect(wbs.importSheet).toHaveBeenCalledTimes(1));
    expect(wbs.importSheet.mock.calls[0]).toEqual([7, file]);
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
  });
});
