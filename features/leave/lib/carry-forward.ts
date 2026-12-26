/**
 * The carry-forward limit of a leave policy. No value means no cap (the whole
 * unused balance carries forward); 0 means nothing carries forward.
 */

import { formatDays } from '@/features/leave/lib/leave-days';

/** @returns `No limit`, `None`, or the count with its unit. */
export function formatCarryForwardLimit(
  limit: number | null | undefined
): string {
  if (limit === null || limit === undefined) return 'No limit';
  return limit === 0 ? 'None' : formatDays(limit);
}

/** @returns Why the backend would refuse the limit, or null when it is fine. */
export function carryForwardLimitError(limit: number | null): string | null {
  if (limit === null) return null;
  return limit >= 0 && Number.isInteger(limit * 2)
    ? null
    : 'Enter 0 or more, in half-day steps.';
}
