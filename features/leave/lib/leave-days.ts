/**
 * Rendering for leave-day counts.
 *
 * Leave is booked in half days, so every count is shown in half-day steps. A
 * monthly accrual of a twelfth of the quota rarely lands on a half, and the
 * backend keeps those figures to two decimals; they are rounded down for
 * display, so a screen never offers more than can be booked. Everything that
 * shows a day count goes through here, so the same value reads the same way on
 * the balance card, the dashboard totals and the apply form.
 */

/**
 * The count rounded down to a half day.
 *
 * @param days - The count as the backend reports it.
 * @returns The largest multiple of 0.5 not above it.
 */
export function floorToHalfDay(days: number): number {
  // The tolerance keeps a float sum a hair under a half at that half.
  return Math.floor(days * 2 + 1e-9) / 2;
}

/**
 * The change a ledger row made, in half-day steps.
 *
 * A monthly accrual is a fraction such as 1.67, so rounding each row on its own
 * would not add up to the balances beside it. An accrual row therefore shows the
 * difference between the rounded balances; every other row moves whole halves.
 *
 * @param tx - The ledger row.
 * @returns The signed change to show.
 */
export function ledgerDayChange(tx: {
  transactionType: string;
  days: number;
  balanceBefore: number;
  balanceAfter: number;
}): number {
  if (tx.transactionType === 'ACCRUAL') {
    return floorToHalfDay(tx.balanceAfter) - floorToHalfDay(tx.balanceBefore);
  }
  return Math.sign(tx.days) * floorToHalfDay(Math.abs(tx.days));
}

/**
 * Renders a day count as a bare number.
 *
 * @param days - The count, e.g. `8`, `10.5`, `60.666666666666664`.
 * @returns `8`, `10.5`, `60.5`.
 */
export function formatDayCount(days: number | null | undefined): string {
  if (days === null || days === undefined || Number.isNaN(days)) return '0';
  return String(floorToHalfDay(days));
}

/**
 * Renders a day count with its unit.
 *
 * @param days - The count.
 * @returns `0.5 days`, `1 day`, `60.5 days`.
 */
export function formatDays(days: number | null | undefined): string {
  const rendered = formatDayCount(days);
  return `${rendered} ${rendered === '1' ? 'day' : 'days'}`;
}
