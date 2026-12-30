/**
 * Where a customer payment stands: Posted, or the shared Reversed mark once
 * an approved payment reversal has undone it. A payment from a backend that
 * predates the status shows no badge.
 */
import { CustomerPaymentStatus } from '@tornotron/echno-core/finance/types';
import { Badge } from '@/components/shadcn/badge';
import { ReversedPaymentBadge } from '@/components/shared/payment-reversals';
import { customerPaymentStatusLabels } from '../lib';

export function CustomerPaymentStatusBadge({
  status,
}: {
  status?: CustomerPaymentStatus;
}) {
  if (status === CustomerPaymentStatus.REVERSED)
    return <ReversedPaymentBadge />;
  if (status === CustomerPaymentStatus.POSTED) {
    return (
      <Badge className="bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400">
        {customerPaymentStatusLabels[status]}
      </Badge>
    );
  }
  return null;
}
