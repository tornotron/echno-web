/**
 * The caches the web app keeps for payments of its own, outside the core
 * finance and contract billing namespaces the core mutations already
 * invalidate: the construction payment vouchers and the payables.
 */
import type { QueryClient } from '@tanstack/react-query';
import { paymentKeys } from '@/hooks/payments/payment-keys';
import { payableKeys } from '@/hooks/payables/payable-keys';

export function invalidatePaymentScreens(queryClient: QueryClient): void {
  queryClient.invalidateQueries({ queryKey: paymentKeys.all });
  queryClient.invalidateQueries({ queryKey: payableKeys.all });
}
