'use client';

/**
 * HR's queue of Earned Leave encashment requests, filtered by status, with
 * approve and reject. Approval takes the days off the employee's Earned
 * Leave balance; the payment itself is made outside Echno. Also holds the
 * button that posts the monthly accrual now instead of waiting for the
 * nightly job.
 */
import { useState } from 'react';
import { format } from 'date-fns';
import { Info, Loader2, RefreshCw } from 'lucide-react';
import { Card, CardContent } from '@/components/shadcn/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/shadcn/alert';
import { Button } from '@/components/shadcn/button';
import { Label } from '@/components/shadcn/label';
import { Textarea } from '@/components/shadcn/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/shadcn/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/shadcn/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/shadcn/table';
import { EmptyState, ListSkeleton, Pagination } from '@/components/common';
import { toast } from '@/lib/styles/toast-styles';
import { getErrorMessage, getErrorTitle } from '@tornotron/echno-core';
import {
  useApproveEncashment,
  useEncashmentQueue,
  useRejectEncashment,
  useRunEarnedLeaveAccrual,
} from '@tornotron/echno-core/leave/hooks';
import {
  EncashmentStatus,
  getEncashmentStatusLabel,
  type LeaveEncashment,
} from '@tornotron/echno-core/leave/types';
import { formatDayFigure } from '@/features/leave/lib/earned-leave';
import { EncashmentStatusBadge } from './encashment-status-badge';

const PAGE_SIZE = 10;
const ALL = 'all';

type Decision = { request: LeaveEncashment; action: 'approve' | 'reject' };

export function EncashmentQueue() {
  const [status, setStatus] = useState<string>(EncashmentStatus.PENDING);
  const [page, setPage] = useState(1);
  const [decision, setDecision] = useState<Decision | null>(null);

  const filter = status === ALL ? undefined : (status as EncashmentStatus);
  const { data, isLoading } = useEncashmentQueue(filter, page - 1, PAGE_SIZE);
  const requests = data?.content ?? [];

  return (
    <div className="space-y-4">
      <Alert>
        <Info className="h-4 w-4" />
        <AlertTitle>Payment happens outside Echno</AlertTitle>
        <AlertDescription>
          Approving a request takes the days off the employee&apos;s Earned
          Leave balance. Pay the employee through your usual payroll. Echno does
          not post anything to payroll or the accounts.
        </AlertDescription>
      </Alert>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Select
          value={status}
          onValueChange={(value) => {
            setStatus(value);
            setPage(1);
          }}
        >
          <SelectTrigger className="w-full sm:w-48" aria-label="Status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All statuses</SelectItem>
            {Object.values(EncashmentStatus).map((s) => (
              <SelectItem key={s} value={s}>
                {getEncashmentStatusLabel(s)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <RunAccrualButton />
      </div>

      <Card className="gap-0 overflow-hidden py-0">
        <CardContent className="p-0">
          {isLoading ? (
            <ListSkeleton label="Loading requests" />
          ) : requests.length === 0 ? (
            <EmptyState
              icon={Info}
              title="No encashment requests"
              description="Requests to be paid for unused earned leave appear here for a decision."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Employee</TableHead>
                  <TableHead>Requested</TableHead>
                  <TableHead className="text-right">Days</TableHead>
                  <TableHead className="text-right">Balance then</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Note</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {requests.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-medium">
                      {r.employeeName || `Employee ${r.employeeId}`}
                    </TableCell>
                    <TableCell>
                      {r.requestedAt
                        ? format(r.requestedAt, 'dd MMM yyyy')
                        : ''}
                    </TableCell>
                    <TableCell className="text-right">
                      {formatDayFigure(r.days)}
                    </TableCell>
                    <TableCell className="text-right">
                      {formatDayFigure(r.balanceAtRequest)}
                    </TableCell>
                    <TableCell>
                      <EncashmentStatusBadge status={r.status} />
                    </TableCell>
                    <TableCell className="text-muted-foreground max-w-64 text-xs">
                      {r.decisionNote || r.note}
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap">
                      {r.status === EncashmentStatus.PENDING && (
                        <div className="flex justify-end gap-2">
                          <Button
                            size="sm"
                            onClick={() =>
                              setDecision({ request: r, action: 'approve' })
                            }
                          >
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              setDecision({ request: r, action: 'reject' })
                            }
                          >
                            Reject
                          </Button>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {(data?.totalPages ?? 0) > 1 && (
        <Pagination
          currentPage={page}
          totalPages={data?.totalPages ?? 1}
          onPageChange={setPage}
        />
      )}

      <DecisionDialog decision={decision} onClose={() => setDecision(null)} />
    </div>
  );
}

function RunAccrualButton() {
  const run = useRunEarnedLeaveAccrual();
  return (
    <Button
      variant="outline"
      disabled={run.isPending}
      onClick={() =>
        run.mutate(undefined, {
          onSuccess: ({ monthsPosted }) =>
            toast.success('Earned Leave accrual posted', {
              description:
                monthsPosted === 0
                  ? 'Every closed month was already posted.'
                  : `${monthsPosted} employee ${monthsPosted === 1 ? 'month' : 'months'} credited.`,
            }),
          onError: (err) =>
            toast.error(getErrorTitle(err, 'Could not run the accrual'), {
              description: getErrorMessage(err),
            }),
        })
      }
    >
      {run.isPending ? (
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
      ) : (
        <RefreshCw className="mr-2 h-4 w-4" />
      )}
      Run accrual now
    </Button>
  );
}

export function DecisionDialog({
  decision,
  onClose,
}: {
  decision: Decision | null;
  onClose: () => void;
}) {
  const approve = useApproveEncashment();
  const reject = useRejectEncashment();
  const [note, setNote] = useState('');

  const approving = decision?.action === 'approve';
  const mutation = approving ? approve : reject;

  const close = () => {
    setNote('');
    onClose();
  };

  const handleConfirm = () => {
    if (!decision) return;
    mutation.mutate(
      { id: decision.request.id, note: note.trim() || undefined },
      {
        onSuccess: () => {
          toast.success(
            approving ? 'Encashment approved' : 'Encashment rejected'
          );
          close();
        },
        onError: (err) =>
          toast.error(
            getErrorTitle(
              err,
              approving ? 'Could not approve' : 'Could not reject'
            ),
            { description: getErrorMessage(err) }
          ),
      }
    );
  };

  const who = decision?.request.employeeName || 'the employee';
  const days = decision ? formatDayFigure(decision.request.days) : '';

  return (
    <Dialog open={!!decision} onOpenChange={(open) => !open && close()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {approving ? 'Approve encashment' : 'Reject encashment'}
          </DialogTitle>
          <DialogDescription>
            {approving
              ? `${days} days will come off ${who}'s Earned Leave balance. Make the payment outside Echno.`
              : `${who}'s balance stays as it is.`}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-1">
          <Label htmlFor="decision-note" className="text-xs">
            Note (optional)
          </Label>
          <Textarea
            id="decision-note"
            rows={3}
            maxLength={500}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={close}>
            Back
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={mutation.isPending}
            variant={approving ? 'default' : 'destructive'}
          >
            {mutation.isPending && (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            )}
            {approving ? 'Approve' : 'Reject'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
