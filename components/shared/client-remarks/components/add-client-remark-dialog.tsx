'use client';

import { useState } from 'react';
import { MessageSquarePlus } from 'lucide-react';
import { useCreateClientRemark } from '@tornotron/echno-core/client-remarks/hooks';
import {
  CLIENT_REMARK_TEXT_MAX,
  type ClientRemarkItemType,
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
import { useCan } from '@/hooks/use-can';
import { CLIENT_REMARK_CREATE_ACCESS } from '@/nav/access/roles';
import { toast } from '@/lib/styles/toast-styles';
import { userFacingErrorMessage } from '@/lib/utils/api-utils';
import { itemNoun, usableNote } from '../lib';

/**
 * "Add remark" for a client or owner on an item they can see. The remark goes
 * to the person responsible for the item. Renders nothing for anyone without
 * `client-remarks:create`, which is only the client or owner role by default.
 */
export function AddClientRemarkButton({
  itemType,
  itemId,
}: {
  itemType: ClientRemarkItemType;
  itemId: string | number;
}) {
  const { allowed } = useCan(CLIENT_REMARK_CREATE_ACCESS);
  const create = useCreateClientRemark();
  const [open, setOpen] = useState(false);
  const [body, setBody] = useState('');
  const noun = itemNoun(itemType);

  if (!allowed) {
    return null;
  }

  const submit = async () => {
    const text = usableNote(body);
    if (!text) return;
    try {
      const remark = await create.mutateAsync({ itemType, itemId, body: text });
      toast.success('Remark sent', {
        description: remark.routedToName
          ? `${remark.routedToName} has been told.`
          : `The team on this ${noun} will see it.`,
      });
      setBody('');
      setOpen(false);
    } catch (error) {
      toast.error(
        userFacingErrorMessage(error, 'The remark could not be sent.')
      );
    }
  };

  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        <MessageSquarePlus className="mr-2 h-4 w-4" />
        Add remark
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add a remark on this {noun}</DialogTitle>
            <DialogDescription>
              Your remark goes to the person responsible for the {noun}. The
              team addresses it and replies with a note before they change the{' '}
              {noun} further.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            aria-label="Remark"
            value={body}
            maxLength={CLIENT_REMARK_TEXT_MAX}
            rows={5}
            placeholder="What would you like the team to look at?"
            onChange={(event) => setBody(event.target.value)}
          />
          <p className="text-muted-foreground text-right text-xs">
            {body.length}/{CLIENT_REMARK_TEXT_MAX}
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={submit}
              disabled={!usableNote(body) || create.isPending}
            >
              {create.isPending ? 'Sending...' : 'Send remark'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
