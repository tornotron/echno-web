const ACRONYMS = new Set(['upi', 'neft', 'rtgs', 'imps', 'gst', 'tds', 'grn']);

/**
 * A stored code as words: `BANK_TRANSFER` and `bank_transfer` both read
 * "Bank transfer". For codes the app has no label map for. Text that is
 * already words is returned as it is.
 */
export function enumLabel(code: string): string {
  if (!/^([A-Z0-9]+|[a-z0-9]+)(_[A-Za-z0-9]+)*$/.test(code)) return code;
  const words = code
    .toLowerCase()
    .split('_')
    .map((word) => (ACRONYMS.has(word) ? word.toUpperCase() : word))
    .join(' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}
