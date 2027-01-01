import type { KeyboardEvent } from 'react';

/**
 * Characters that `<input type="number">` accepts as exponent (`e`/`E`) or
 * sign (`+`/`-`) notation. They let a user type values like `1e5` or `+3`
 * into cost, quantity and threshold fields, which is never wanted here.
 */
const BLOCKED_NUMBER_KEYS = new Set(['e', 'E', '+', '-']);

/**
 * The same list without the sign characters, for fields whose valid range
 * genuinely crosses zero. Inspection checklists are the case that needs it:
 * a numeric element carries a `validation.min` that may be negative, so the
 * template author has to be able to type `-5` into the bound and the
 * inspector has to be able to answer with a negative reading. Exponent
 * notation stays blocked, since `1e5` is never a wanted keystroke.
 */
const BLOCKED_EXPONENT_KEYS = new Set(['e', 'E']);

/**
 * blockNonNumericKeys
 *
 * Keydown guard for numeric inputs. A native `<input type="number">` treats
 * `e`/`E` as exponential notation and `+`/`-` as a sign, so those keystrokes
 * pass straight through. This prevents exactly those four keys and leaves
 * everything else untouched: digits, the decimal point, and every editing or
 * navigation key (Backspace, Delete, Tab, arrows, Enter, copy/paste shortcuts)
 * still work, because only single-character key values are ever blocked.
 *
 * It only calls `preventDefault`; it never reads or rewrites the field value,
 * so numeric parsing, validation and submit handling are unaffected.
 *
 * Pass `allowSigned` for a field whose range crosses zero. That keeps `e`/`E`
 * blocked and lets `+`/`-` through.
 */
export function blockNonNumericKeys(
  event: KeyboardEvent<HTMLInputElement>,
  allowSigned = false
): void {
  const blocked = allowSigned ? BLOCKED_EXPONENT_KEYS : BLOCKED_NUMBER_KEYS;
  if (blocked.has(event.key)) {
    event.preventDefault();
  }
}

/**
 * Drops the zeros a number field picks up in front of its first digit, so
 * typing `5` into a field showing `0` reads `5` and not `05`. A single zero
 * before the decimal point stays (`0.5`), as does a lone `0`.
 *
 * @param raw - The text the input holds.
 * @returns The same number without leading zeros.
 */
export function stripLeadingZeros(raw: string): string {
  return raw.replace(/^([+-]?)0+(?=\d)/, '$1');
}

/**
 * The text a controlled number field should show for its `value`.
 *
 * A field bound to a number cannot hold the in-between states typing goes
 * through: emptied, the form stores 0 and the 0 comes straight back, so it
 * could never be deleted. The field keeps what the user typed as `draft` and
 * shows it while it still means the stored value. An empty draft stands for
 * the 0 or NaN a cleared field is parsed to, and a typed 0 stands for the
 * empty string of a field bound to `value || ''`, so `0.05` can be typed there.
 *
 * @param value - The number the form holds, or the same as text.
 * @param draft - What the user last typed, if anything.
 * @returns The text to render.
 */
export function numberFieldDisplay(
  value: number | string,
  draft: string | undefined
): string {
  const stored = typeof value === 'string' ? Number(value) : value;
  if (draft !== undefined) {
    if (draft === '' && (stored === 0 || Number.isNaN(stored))) return '';
    if (draft !== '' && Number(draft) === stored) return draft;
  }
  return Number.isNaN(stored) ? '' : String(value);
}

/** Digits after the decimal point, reading `1e-7` as seven. */
function decimalPlaces(value: number): number {
  const [mantissa, exponent = '0'] = String(value).split('e');
  const places = mantissa.split('.')[1]?.length ?? 0;
  return Math.min(Math.max(places - Number(exponent), 0), 20);
}

function toBound(bound: number | string | undefined, fallback: number): number {
  if (bound === undefined || bound === '') return fallback;
  const number = Number(bound);
  return Number.isNaN(number) ? fallback : number;
}

/**
 * Moves a number field's text by a count of steps, inside its bounds. The sum
 * is rounded to the decimals of the value and the step, so 0.1 and 0.2 make
 * 0.3. A value already past a bound is never moved the other way.
 *
 * @param current - The text in the field; empty counts as 0.
 * @param count - Steps to take, negative for down.
 * @param bounds - The field's own `step`, `min` and `max`.
 * @returns The new text, or `current` when there is nowhere to go.
 */
export function stepNumber(
  current: string,
  count: number,
  bounds: {
    step?: number | string;
    min?: number | string;
    max?: number | string;
  }
): string {
  const parsedStep = Number(bounds.step ?? 1);
  const step = parsedStep > 0 ? parsedStep : 1;
  const min = toBound(bounds.min, Number.NEGATIVE_INFINITY);
  const max = toBound(bounds.max, Number.POSITIVE_INFINITY);
  const from = Number(current) || 0;
  const places = Math.max(decimalPlaces(from), decimalPlaces(step));
  const target = Math.min(
    max,
    Math.max(min, Number((from + step * count).toFixed(places)))
  );
  const wrongWay = count > 0 ? target < from : target > from;
  if (current !== '' && wrongWay) return current;
  return Math.abs(target) < 1e-6 || Math.abs(target) >= 1e21
    ? target.toFixed(Math.min(decimalPlaces(target), 20))
    : String(target);
}

/**
 * Reads a pasted amount such as `₹ 1,23,456.50` or `18 %`.
 *
 * @param text - The clipboard text.
 * @param allowSigned - Whether the field takes a minus sign.
 * @returns The bare number, or undefined when the text is not one.
 */
export function cleanPastedNumber(
  text: string,
  allowSigned = false
): string | undefined {
  const bare = text
    .trim()
    .replace(/^([+-]?)\s*(?:₹|rs\.?|inr)\s*/i, '$1')
    .replaceAll(/[,\s]/g, '')
    .replace(/%$/, '');
  const pattern = allowSigned
    ? /^[+-]?(\d+\.?\d*|\.\d+)$/
    : /^(\d+\.?\d*|\.\d+)$/;
  return pattern.test(bare) ? bare.replace(/^\+/, '') : undefined;
}
