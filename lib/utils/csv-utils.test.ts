import { afterEach, describe, expect, spyOn, test } from 'bun:test';

import { downloadCsv } from './csv-utils';

let restore: (() => void)[] = [];
afterEach(() => {
  for (const undo of restore) undo();
  restore = [];
});

/** Runs a download and returns the file text without its BOM. */
async function exported(cells: string[]): Promise<string> {
  let blob: Blob | undefined;
  const create = spyOn(URL, 'createObjectURL').mockImplementation(((
    value: Blob
  ) => {
    blob = value;
    return 'blob:csv';
  }) as never);
  const revoke = spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
  const click = spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(
    () => {}
  );
  restore.push(
    () => create.mockRestore(),
    () => revoke.mockRestore(),
    () => click.mockRestore()
  );

  downloadCsv('x.csv', [cells]);
  const text = await blob!.text();
  return text.replace(/^\uFEFF/, '');
}

describe('downloadCsv', () => {
  test.each([
    '=HYPERLINK("http://x","y")',
    '+91 99999 99999',
    '-2+3',
    '@SUM(A1)',
    '\t=1',
    '\r=1',
    '-',
  ])('neutralises %p', async (cell) => {
    expect(await exported([cell])).toBe(`"'${cell.replaceAll('"', '""')}"`);
  });

  test.each([
    '-1500.50',
    '+12',
    '-.5',
    '-1e3',
    'Cement',
    '',
    'a=b',
    '2026-01-05',
  ])('leaves %p as it is', async (cell) => {
    expect(await exported([cell])).toBe(`"${cell}"`);
  });
});
