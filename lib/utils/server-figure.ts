/**
 * Text for a header figure the server counts (echno-backend#1130): the number
 * once it has arrived, an ellipsis while it loads, and a dash when the read
 * failed or the figure is not the caller's to see. A failed read is never
 * shown as a zero.
 *
 * @param value - The figure, or null/undefined when absent.
 * @param failed - Whether the figures read failed.
 * @param format - How to print the number; plain digits when omitted.
 */
export function figureText(
  value: number | null | undefined,
  failed: boolean,
  format: (n: number) => string = String
): string {
  if (failed || value === null) return '—';
  if (value === undefined) return '…';
  return format(value);
}
