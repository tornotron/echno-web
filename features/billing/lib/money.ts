/** Rupee formatting for the billing surfaces. Prices arrive in rupees, checkout amounts in paise. */

import { formatRupees } from '@/lib/utils/currency';

export function formatPaise(paise: number | null | undefined): string {
  return formatRupees(typeof paise === 'number' ? paise / 100 : paise);
}

export { formatRupees } from '@/lib/utils/currency';
