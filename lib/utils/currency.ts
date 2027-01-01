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

/** An amount in lakhs, or a dash when none is recorded. */
export function formatLakhs(rupees: number | undefined, digits = 1): string {
  return rupees === undefined ? '—' : `₹${(rupees / 100_000).toFixed(digits)}L`;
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
