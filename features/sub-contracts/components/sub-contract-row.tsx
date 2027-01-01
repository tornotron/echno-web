import { Badge } from '@/components/shadcn/badge';
import { formatRupeesShort } from '@/lib/utils/currency';
import { Checkbox } from '@/components/shadcn/checkbox';
import { TableCell, TableRow } from '@/components/shadcn/table';
import { AlertCircle, Clock, User } from 'lucide-react';
import { format, differenceInDays } from 'date-fns';
import type { SubContract } from '@/types/third-party/sub-contract';

const typeLabels: Record<string, string> = {
  lumpsum: 'Lump Sum',
  itemRate: 'Item Rate',
  timeAndMaterial: 'Time & Material',
  costPlus: 'Cost Plus',
  unitPrice: 'Unit Price',
};

const statusBadgeClasses: Record<string, string> = {
  draft: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-900 dark:text-zinc-300',
  active: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300',
  onHold:
    'bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300',
  completed: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300',
  terminated: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300',
  expired: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300',
};

const statusLabels: Record<string, string> = {
  draft: 'Draft',
  active: 'Active',
  onHold: 'On Hold',
  completed: 'Completed',
  terminated: 'Terminated',
  expired: 'Expired',
};

const paymentBadgeClasses: Record<string, string> = {
  notStarted: 'text-xs bg-zinc-50 border-zinc-200',
  inProgress: 'text-xs bg-blue-50 border-blue-200',
  fullyPaid: 'text-xs bg-green-50 border-green-200',
  overdue: 'text-xs bg-red-50 border-red-200',
};

const paymentStatusLabels: Record<string, string> = {
  notStarted: 'Not Started',
  inProgress: 'In Progress',
  fullyPaid: 'Fully Paid',
  overdue: 'Overdue',
};

const getProgressColor = (percentage: number) => {
  if (percentage === 100) return 'bg-green-500';
  if (percentage >= 75) return 'bg-blue-500';
  if (percentage >= 50) return 'bg-yellow-500';
  return 'bg-orange-500';
};

interface SubContractRowProps {
  contract: SubContract;
  onClick: () => void;
  isSelected: boolean;
  onSelect: (checked: boolean) => void;
}

export function SubContractRow({
  contract,
  onClick,
  isSelected,
  onSelect,
}: SubContractRowProps) {
  const daysRemaining = differenceInDays(contract.endDate, new Date());
  const isNearDeadline = daysRemaining > 0 && daysRemaining <= 30;

  return (
    <TableRow
      role="button"
      tabIndex={0}
      className="cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === ' ') {
          e.preventDefault();
          onClick();
        } else if (e.key === 'Enter') onClick();
      }}
    >
      <TableCell onClick={(e) => e.stopPropagation()}>
        <Checkbox
          checked={isSelected}
          onCheckedChange={(checked) => onSelect(checked as boolean)}
          aria-label={`Select ${contract.contractId}`}
        />
      </TableCell>
      <TableCell>
        <div>
          <div className="font-medium">{contract.contractName}</div>
          <div className="text-sm text-zinc-500">{contract.projectName}</div>
          <div className="mt-1 flex items-center space-x-1 text-xs text-zinc-400">
            <Clock className="h-3 w-3" />
            <span>{format(contract.endDate, 'MMM d, yyyy')}</span>
            {isNearDeadline && (
              <AlertCircle className="ml-1 h-3 w-3 text-orange-500" />
            )}
          </div>
        </div>
      </TableCell>
      <TableCell>
        <div className="flex items-center space-x-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-blue-500 to-blue-600">
            <User className="h-5 w-5 text-white" />
          </div>
          <div>
            <p className="font-medium text-zinc-900 dark:text-zinc-100">
              {contract.contractorName}
            </p>
            <p className="text-sm text-zinc-500 dark:text-zinc-500">
              {contract.contactPerson}
            </p>
          </div>
        </div>
      </TableCell>
      <TableCell>
        <Badge variant="outline">{typeLabels[contract.type]}</Badge>
      </TableCell>
      <TableCell>
        <div className="w-full">
          <div className="mb-1 flex items-center justify-between">
            <span className="text-sm font-medium">
              {contract.completionPercentage}%
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-zinc-200 dark:bg-zinc-700">
            <div
              className={`h-2 rounded-full ${getProgressColor(contract.completionPercentage)}`}
              style={{ width: `${contract.completionPercentage}%` }}
            />
          </div>
        </div>
      </TableCell>
      <TableCell>
        <div className="font-semibold text-blue-600 dark:text-blue-400">
          {formatRupeesShort(contract.contractValue)}
        </div>
        <div className="text-xs text-zinc-500">
          Paid: {formatRupeesShort(contract.totalPaid)}
        </div>
      </TableCell>
      <TableCell>
        {(contract.totalDue ?? 0) > 0 ? (
          <span className="font-semibold text-orange-600 dark:text-orange-400">
            {formatRupeesShort(contract.totalDue)}
          </span>
        ) : (
          <span className="text-green-600 dark:text-green-400">Paid</span>
        )}
      </TableCell>
      <TableCell>
        <div className="space-y-1">
          <Badge className={statusBadgeClasses[contract.status]}>
            {statusLabels[contract.status]}
          </Badge>
          <div>
            <Badge
              variant="outline"
              className={paymentBadgeClasses[contract.paymentStatus]}
            >
              {paymentStatusLabels[contract.paymentStatus]}
            </Badge>
          </div>
        </div>
      </TableCell>
    </TableRow>
  );
}
