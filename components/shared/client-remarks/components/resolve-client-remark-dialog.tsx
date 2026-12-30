'use client';

import { useState } from 'react';
import { useResolveClientRemark } from '@tornotron/echno-core/client-remarks/hooks';
import {
  CLIENT_REMARK_TEXT_MAX,
  type ClientRemark,
} from '@tornotron/echno-core/client-remarks/types';
import { Button } from '@/components/shadcn/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/shadcn/dialog';
import { Textarea } from '@/components/shadcn/textarea';
import { toast } from '@/lib/styles/toast-styles';
import { userFacingErrorMessage } from '@/lib/utils/api-utils';
import { usableNote } from '../lib';

/** Resolves an open remark. A note saying how it was addressed is required. */
export function ResolveClientRemarkDialog({
  remark,
  open,
  onOpenChange,
}: {
  remark: ClientRemark;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const resolve = useResolveClientRemark();
  const [note, setNote] = useState('');

  const submit = async () => {
    const text = usableNote(note);
    if (!text) return;
    try {
      await resolve.mutateAsync({ id: remark.id, dto: { note: text } });
      toast.success('Remark resolved', {
        description: remark.authorName
          ? `${remark.authorName} has been told how it was addressed.`
          : undefined,
      });
      setNote('');
      onOpenChange(false);
    } catch (error) {
      toast.error(
        userFacingErrorMessage(error, 'The remark could not be resolved.')
      );
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Resolve client remark</DialogTitle>
          <DialogDescription>
            Say how the remark was addressed. The note is sent to{' '}
            {remark.authorName ?? 'the client'} and kept with the remark.
          </DialogDescription>
        </DialogHeader>
        <blockquote className="border-l-2 pl-3 text-sm text-zinc-600 dark:text-zinc-400">
          {remark.body}
        </blockquote>
        <Textarea
          aria-label="Resolution note"
          value={note}
          maxLength={CLIENT_REMARK_TEXT_MAX}
          rows={4}
          placeholder="What was done about it?"
          onChange={(event) => setNote(event.target.value)}
        />
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={submit}
            disabled={!usableNote(note) || resolve.isPending}
          >
            {resolve.isPending ? 'Resolving...' : 'Resolve'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
