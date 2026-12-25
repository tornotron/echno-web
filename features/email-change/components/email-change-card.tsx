'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { userKeys } from '@tornotron/echno-core/user/hooks/keys';
import { Loader2, Mail } from 'lucide-react';
import { getErrorMessage, getErrorTitle } from '@tornotron/echno-core';
import {
  useCancelEmailChange,
  useMyEmailChangeRequests,
  useRequestEmailChange,
} from '@tornotron/echno-core/email-change-requests/hooks';
import { isEmailChangeOpen } from '@tornotron/echno-core/email-change-requests/types';
import { Button } from '@/components/shadcn/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/shadcn/card';
import { Input } from '@/components/shadcn/input';
import { toast } from '@/lib/styles/toast-styles';
import { EmailChangeStatusBadge } from './email-change-status-badge';
import {
  currentRequest,
  looksLikeEmail,
  statusNote,
} from '../lib/email-change-status';

/**
 * The person's own sign-in address on their profile, and the one way to
 * change it: a request a System Admin approves. While a request is open it is
 * shown with a cancel button instead of the form.
 */
export function EmailChangeCard({ currentEmail }: { currentEmail: string }) {
  const { data: requests, isLoading, error } = useMyEmailChangeRequests();
  const queryClient = useQueryClient();
  const requestChange = useRequestEmailChange();
  const cancel = useCancelEmailChange();
  const [newEmail, setNewEmail] = useState('');

  const current = currentRequest(requests);
  const open = current ? isEmailChangeOpen(current) : false;
  // Without a successful read nobody knows whether a request is open, so the
  // form waits for one rather than offering a second request.
  const known = requests !== undefined;

  // Once the change is applied the profile still holds the old address; read
  // it again so the header and this card show the new one.
  const applied =
    current?.status === 'APPLIED' &&
    current.newEmail.toLowerCase() !== currentEmail.toLowerCase();
  useEffect(() => {
    if (applied) void queryClient.invalidateQueries({ queryKey: userKeys.all });
  }, [applied, queryClient]);
  const trimmed = newEmail.trim();
  const sameAsNow = trimmed.toLowerCase() === currentEmail.trim().toLowerCase();
  const canSubmit =
    !requestChange.isPending && looksLikeEmail(trimmed) && !sameAsNow;

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!canSubmit) return;
    requestChange.mutate(trimmed, {
      onSuccess: () => {
        setNewEmail('');
        toast.success('Request sent', {
          description:
            'A System Admin will review it. Your sign-in address stays the same until then.',
        });
      },
      onError: (error) =>
        toast.error(getErrorTitle(error, 'Could not send the request'), {
          description: getErrorMessage(error),
        }),
    });
  };

  const onCancel = () => {
    if (!current) return;
    cancel.mutate(current.id, {
      onSuccess: () => toast.success('Request cancelled'),
      onError: (error) =>
        toast.error(getErrorTitle(error, 'Could not cancel the request'), {
          description: getErrorMessage(error),
        }),
    });
  };

  return (
    <Card data-testid="email-change-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-sm font-semibold">
          <Mail className="h-5 w-5" />
          Sign-in email
        </CardTitle>
        <CardDescription className="text-xs">
          You sign in with <span className="font-medium">{currentEmail}</span>.
          To change it, send a request; a System Admin approves it.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {current && (
          <div
            className="space-y-2 rounded-lg border p-4"
            data-testid="email-change-current"
          >
            <EmailChangeStatusBadge status={current.status} />
            <p className="text-muted-foreground text-sm">
              {statusNote(current)}
            </p>
            {current.status === 'PENDING' && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={cancel.isPending}
                onClick={onCancel}
                data-testid="email-change-cancel"
              >
                {cancel.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Cancel request
              </Button>
            )}
          </div>
        )}

        {error && !known && (
          <p
            className="text-destructive text-sm"
            data-testid="email-change-load-error"
          >
            {getErrorMessage(error)}
          </p>
        )}

        {!isLoading && known && !open && (
          <form
            onSubmit={onSubmit}
            className="flex flex-col gap-2 sm:flex-row"
            data-testid="email-change-form"
          >
            <Input
              type="email"
              placeholder="New email address"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              aria-label="New email address"
              autoComplete="email"
              data-testid="email-change-input"
            />
            <Button
              type="submit"
              disabled={!canSubmit}
              data-testid="email-change-submit"
            >
              {requestChange.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Request change
            </Button>
          </form>
        )}
        {trimmed && sameAsNow && !open && (
          <p className="text-muted-foreground text-xs">
            That is the address you already sign in with.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
