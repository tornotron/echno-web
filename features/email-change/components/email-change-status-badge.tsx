import { Badge } from '@/components/shadcn/badge';
import {
  Ban,
  CheckCircle,
  Clock,
  HelpCircle,
  Loader2,
  XCircle,
} from 'lucide-react';
import type { EmailChangeStatus } from '@tornotron/echno-core/email-change-requests/types';
import { cn } from '@/lib/utils';
import { STATUS_LABEL } from '../lib/email-change-status';

const MUTED = 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300';
const RED = 'bg-red-100 text-red-700 dark:bg-red-900/20 dark:text-red-300';

const STATUS_STYLE: Record<
  EmailChangeStatus,
  { className: string; icon: React.ElementType }
> = {
  PENDING: {
    className:
      'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/20 dark:text-yellow-300',
    icon: Clock,
  },
  APPROVED: {
    className:
      'bg-blue-100 text-blue-700 dark:bg-blue-900/20 dark:text-blue-300',
    icon: Loader2,
  },
  APPLIED: {
    className:
      'bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-300',
    icon: CheckCircle,
  },
  REJECTED: { className: RED, icon: XCircle },
  FAILED: { className: RED, icon: XCircle },
  CANCELLED: { className: MUTED, icon: Ban },
  UNKNOWN: { className: MUTED, icon: HelpCircle },
};

export function EmailChangeStatusBadge({
  status,
  className,
}: {
  status: EmailChangeStatus;
  className?: string;
}) {
  const style = STATUS_STYLE[status] ?? STATUS_STYLE.UNKNOWN;
  const Icon = style.icon;
  return (
    <Badge className={cn(style.className, className)}>
      <Icon className="mr-1 h-3 w-3" />
      {STATUS_LABEL[status] ?? STATUS_LABEL.UNKNOWN}
    </Badge>
  );
}
