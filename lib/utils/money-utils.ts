/**
 * Reading money off the wire. A missing amount shown as 0 reads as a real
 * amount, so neither function ever substitutes one.
 */

/** A number or a numeric string, or `NaN` for anything else. */
function readNumber(val: unknown): number {
  const readable =
    typeof val === 'number' || (typeof val === 'string' && val.trim() !== '');
  const n = readable ? Number(val) : Number.NaN;
  return Number.isFinite(n) ? n : Number.NaN;
}

/**
 * Reads an amount the record cannot be shown without.
 *
 * @throws {TypeError} When the amount is missing or unreadable.
 */
export function requiredAmount(val: unknown, field: string): number {
  const n = readNumber(val);
  if (Number.isNaN(n)) {
    throw new TypeError(`Missing or unreadable ${field}`);
  }
  return n;
}

/**
 * Reads an amount the backend can legitimately send as null.
 *
 * @returns The amount, or `undefined` when none is recorded.
 * @throws {TypeError} When a value is present but is not a number.
 */
export function optionalAmount(
  val: unknown,
  field: string
): number | undefined {
  if (val === undefined || val === null) return undefined;
  return requiredAmount(val, field);
}
