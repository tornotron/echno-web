'use client';

import { useState } from 'react';
import { format } from 'date-fns';
import { Check, Loader2, X } from 'lucide-react';
import { getErrorMessage, getErrorTitle } from '@tornotron/echno-core';
import {
  useApproveEmailChange,
  useRejectEmailChange,
} from '@tornotron/echno-core/email-change-requests/hooks';
import {
  isEmailChangePending,
  type EmailChangeRequest,
} from '@tornotron/echno-core/email-change-requests/types';
import { Button } from '@/components/shadcn/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/shadcn/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/shadcn/table';
import { Textarea } from '@/components/shadcn/textarea';
import { toast } from '@/lib/styles/toast-styles';
import { EmailChangeStatusBadge } from './email-change-status-badge';
import { Card } from '@/components/shadcn/card';

const formatWhen = (date?: Date) =>
  date ? format(date, 'MMM dd, yyyy h:mm a') : '—';

/** Approve and reject for one waiting request. */
export function EmailChangeDecision({
  request,
}: {
  request: EmailChangeRequest;
}) {
  const approve = useApproveEmailChange();
  const reject = useRejectEmailChange();
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');

  if (!isEmailChangePending(request)) return null;
  const busy = approve.isPending || reject.isPending;
  const who = request.userName ?? request.currentEmail ?? 'this person';

  // Promise callbacks, not mutate options: a decided row leaves the Waiting
  // list and unmounts, which would drop per-call callbacks and their toast.
  const onApprove = () =>
    approve
      .mutateAsync(request.id)
      .then(() =>
        toast.success('Approved', {
          description: `${who} will sign in with ${request.newEmail} once the change goes through, usually within a minute or two.`,
        })
      )
      .catch((error: unknown) =>
        toast.error(getErrorTitle(error, 'Could not approve the request'), {
          description: getErrorMessage(error),
        })
      );

  const onReject = () =>
    reject
      .mutateAsync({ id: request.id, reason })
      .then(() => {
        setRejecting(false);
        setReason('');
        toast.success('Rejected', { description: `${who} has been told.` });
      })
      .catch((error: unknown) =>
        toast.error(getErrorTitle(error, 'Could not reject the request'), {
          description: getErrorMessage(error),
        })
      );

  return (
    <div className="flex items-center gap-2">
      <Button
        type="button"
        size="sm"
        disabled={busy}
        onClick={onApprove}
        data-testid="email-change-approve"
      >
        {approve.isPending ? (
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        ) : (
          <Check className="mr-2 h-4 w-4" />
        )}
        Approve
      </Button>
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="text-destructive"
        disabled={busy}
        onClick={() => setRejecting(true)}
        data-testid="email-change-reject"
      >
        <X className="mr-2 h-4 w-4" />
        Reject
      </Button>

      <Dialog open={rejecting} onOpenChange={setRejecting}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Reject this request?</DialogTitle>
            <DialogDescription>
              {who} keeps signing in with{' '}
              {request.currentEmail ?? 'their current address'}. The reason, if
              you give one, is shown to them.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            maxLength={500}
            placeholder="Reason (optional)"
            aria-label="Reason"
            data-testid="email-change-reject-reason"
          />
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setRejecting(false)}
            >
              Keep it
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={reject.isPending}
              onClick={onReject}
              data-testid="email-change-reject-confirm"
            >
              {reject.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Reject
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/** The organization's sign-in email change requests, newest first. */
export function EmailChangeTable({
  requests,
}: {
  requests: EmailChangeRequest[];
}) {
  return (
    <Card className="overflow-x-auto py-0">
      <Table data-testid="email-change-table">
        <TableHeader>
          <TableRow>
            <TableHead>Person</TableHead>
            <TableHead>Current email</TableHead>
            <TableHead>New email</TableHead>
            <TableHead>Requested</TableHead>
            <TableHead>Status</TableHead>
            <TableHead />
          </TableRow>
        </TableHeader>
        <TableBody>
          {requests.map((request) => (
            <TableRow key={request.id} data-testid="email-change-row">
              <TableCell className="font-medium">
                {request.userName ?? '—'}
              </TableCell>
              <TableCell>{request.currentEmail ?? '—'}</TableCell>
              <TableCell>{request.newEmail}</TableCell>
              <TableCell>{formatWhen(request.requestedAt)}</TableCell>
              <TableCell>
                <div className="space-y-1">
                  <EmailChangeStatusBadge status={request.status} />
                  {request.decidedByName && (
                    <p className="text-muted-foreground text-xs">
                      by {request.decidedByName}
                    </p>
                  )}
                  {request.rejectionReason && (
                    <p className="text-muted-foreground text-xs">
                      {request.rejectionReason}
                    </p>
                  )}
                  {request.failureReason && (
                    <p className="text-destructive text-xs">
                      {request.failureReason}
                    </p>
                  )}
                </div>
              </TableCell>
              <TableCell>
                <EmailChangeDecision request={request} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}
