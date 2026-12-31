import { Badge } from '@/components/shadcn/badge';
import {
  EncashmentStatus,
  getEncashmentStatusLabel,
} from '@tornotron/echno-core/leave/types';

const CLASSES: Record<EncashmentStatus, string> = {
  [EncashmentStatus.PENDING]:
    'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',
  [EncashmentStatus.APPROVED]:
    'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
  [EncashmentStatus.REJECTED]:
    'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300',
  [EncashmentStatus.CANCELLED]:
    'bg-zinc-100 text-zinc-800 dark:bg-zinc-900 dark:text-zinc-300',
};

export function EncashmentStatusBadge({
  status,
}: {
  status: EncashmentStatus;
}) {
  return (
    <Badge variant="outline" className={`border-0 ${CLASSES[status]}`}>
      {getEncashmentStatusLabel(status)}
    </Badge>
  );
}
