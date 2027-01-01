/** Rupee formatting shared across features. */

const inr = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

/** Empty for anything that is not a finite number, so a missing amount never prints as "NaN". */
export function formatRupees(rupees: number | null | undefined): string {
  if (typeof rupees !== 'number' || !Number.isFinite(rupees)) return '';
  return inr.format(rupees);
}

const shortInr = (digits: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    notation: 'compact',
    maximumFractionDigits: digits,
  });
const inLakhs = shortInr(1);
const inCrores = shortInr(2);

/**
 * A rupee amount short enough for a tile or a chart axis: in full below a
 * lakh, then `₹6.2L`, then `₹7.01Cr`. The only short form the app uses, so the
 * same amount reads the same on every page. Never millions or thousands.
 *
 * @param rupees - The amount.
 * @returns The short text, or a dash when no amount is recorded.
 */
export function formatRupeesShort(rupees: number | null | undefined): string {
  if (typeof rupees !== 'number' || !Number.isFinite(rupees)) return '—';
  const size = Math.abs(rupees);
  if (size < 100_000) return inr.format(rupees);
  return (size < 10_000_000 ? inLakhs : inCrores).format(rupees);
}

/**
 * The sign shown in front of an amount field.
 *
 * @param code - ISO currency code; rupees when none is chosen.
 * @returns The symbol, such as `₹` or `$`, or the code when it has none.
 */
export function currencySymbol(code: string | null | undefined): string {
  try {
    const parts = new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: code?.trim() || 'INR',
      currencyDisplay: 'narrowSymbol',
    }).formatToParts(0);
    return parts.find((part) => part.type === 'currency')?.value ?? '₹';
  } catch {
    return code ?? '₹';
  }
}
