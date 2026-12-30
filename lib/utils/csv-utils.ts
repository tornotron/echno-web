/**
 * Client-side CSV export.
 *
 * Builds the file in the browser from data already in the query cache, so a
 * table can be exported without a reporting endpoint behind it.
 */

/** A CSV grid: the first row is conventionally the header. */
export type CsvRows = readonly (readonly string[])[];

/** A leading character that makes a spreadsheet evaluate the cell. */
const FORMULA_START = /^[=+\-@\t\r]/;

/** A plain signed or unsigned number, which a spreadsheet reads as a value. */
const PLAIN_NUMBER = /^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/;

/**
 * Stops a cell from running as a formula (CSV injection) by prefixing it with a
 * single quote, as OWASP advises. Numbers such as `-1500.00` are left alone so
 * they stay numeric in the sheet.
 */
function neutralise(cell: string): string {
  return FORMULA_START.test(cell) && !PLAIN_NUMBER.test(cell)
    ? `'${cell}`
    : cell;
}

/**
 * Quotes every cell unconditionally.
 *
 * Cheaper than deciding per cell whether a comma, quote or newline is present,
 * and spreadsheet software strips the quotes on the way back in either way.
 */
function toCsv(rows: CsvRows): string {
  return rows
    .map((row) =>
      row
        .map((cell) => `"${neutralise(String(cell)).replaceAll('"', '""')}"`)
        .join(',')
    )
    .join('\n');
}

/**
 * Serialises `rows` into a CSV file body.
 *
 * Prefixed with a UTF-8 BOM so Excel reads accented names and the `£`/`€`
 * signs correctly instead of mojibake. Without it, Excel assumes the legacy
 * system codepage.
 *
 * @param rows - Grid to serialise, header row included.
 */
export function csvBlob(rows: CsvRows): Blob {
  return new Blob(['﻿', toCsv(rows)], {
    type: 'text/csv;charset=utf-8;',
  });
}

/**
 * Triggers a download of `rows` as a CSV file, BOM included (see
 * {@link csvBlob}).
 *
 * @param filename - Name offered to the browser, including the `.csv` suffix.
 * @param rows - Grid to serialise, header row included.
 */
export function downloadCsv(filename: string, rows: CsvRows): void {
  const blob = csvBlob(rows);
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();

  URL.revokeObjectURL(url);
}
