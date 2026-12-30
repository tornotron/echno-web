/**
 * The "Reversed" mark on a payment undone by an approved payment reversal.
 * Rendered from the payment's own status, so it needs no second query and
 * shows in lists as well as on the page.
 */
import { Undo2 } from 'lucide-react';
import { Badge } from '@/components/shadcn/badge';

export function ReversedPaymentBadge() {
  return (
    <Badge className="bg-red-100 text-red-700 dark:bg-red-900/20 dark:text-red-400">
      <Undo2 className="mr-1 h-3 w-3" />
      Reversed
    </Badge>
  );
}
