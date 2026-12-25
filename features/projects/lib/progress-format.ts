/**
 * Project progress is shown as a whole-number percentage everywhere. The
 * backend reports it with decimals, so every place that displays it goes
 * through here and the figures agree with each other.
 */
export function wholePercent(value: number | null | undefined): number {
  if (value == null || !Number.isFinite(value)) return 0;
  return Math.round(value);
}

/** `wholePercent` with the percent sign, for labels and tooltips. */
export function formatPercent(value: unknown): string {
  return typeof value === 'number'
    ? `${wholePercent(value)}%`
    : `${String(value)}%`;
}
