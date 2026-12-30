'use client';

import { useState } from 'react';
import { format } from 'date-fns';
import { MessageSquareWarning } from 'lucide-react';
import type {
  ClientRemark,
  ClientRemarkItemType,
} from '@tornotron/echno-core/client-remarks/types';
import { Alert, AlertDescription, AlertTitle } from '@/components/shadcn/alert';
import { Button } from '@/components/shadcn/button';
import { useCan } from '@/hooks/use-can';
import { CLIENT_REMARK_RESOLVE_ACCESS } from '@/nav/access/roles';
import { itemNoun, mayResolve } from '../lib';
import { ResolveClientRemarkDialog } from './resolve-client-remark-dialog';

function when(remark: ClientRemark): string | null {
  if (!remark.createdAt) return null;
  const date = new Date(remark.createdAt);
  return Number.isNaN(date.getTime()) ? null : format(date, 'PPp');
}

/**
 * The open client remarks on an item, each with who left it and, for someone
 * who may resolve it, a Resolve action that asks for a note. Renders nothing
 * when no remark is open.
 */
export function ClientRemarkBanner({
  itemType,
  open,
  canEditItem,
}: {
  itemType: ClientRemarkItemType;
  /** The item's open remarks, from {@link useClientRemarkHold}. */
  open: readonly ClientRemark[];
  /** Whether the caller may change the item, which also lets them resolve. */
  canEditItem: boolean;
}) {
  const { allowed: canResolve } = useCan(CLIENT_REMARK_RESOLVE_ACCESS);
  const [resolving, setResolving] = useState<ClientRemark | null>(null);

  if (open.length === 0) {
    return null;
  }
  const noun = itemNoun(itemType);

  return (
    <Alert
      data-testid="client-remark-banner"
      className="border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/30"
    >
      <MessageSquareWarning className="h-4 w-4" />
      <AlertTitle>
        {open.length === 1
          ? 'Open client remark'
          : `${open.length} open client remarks`}
      </AlertTitle>
      <AlertDescription>
        <p className="mb-2">
          Changes and additions to this {noun} are held until each remark is
          resolved with a note.
        </p>
        <ul className="space-y-2">
          {open.map((remark) => (
            <li
              key={remark.id}
              className="flex flex-wrap items-start justify-between gap-2 rounded-md border border-amber-200 bg-white/60 p-2 dark:border-amber-900 dark:bg-zinc-900/40"
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm whitespace-pre-wrap text-zinc-900 dark:text-zinc-100">
                  {remark.body}
                </p>
                <p className="text-muted-foreground mt-1 text-xs">
                  {remark.authorName ?? 'Client'}
                  {when(remark) ? `, ${when(remark)}` : ''}
                  {remark.routedToName
                    ? `. Sent to ${remark.routedToMe ? 'you' : remark.routedToName}.`
                    : ''}
                </p>
              </div>
              {mayResolve(remark, canResolve, canEditItem) && (
                <Button size="sm" onClick={() => setResolving(remark)}>
                  Resolve
                </Button>
              )}
            </li>
          ))}
        </ul>
      </AlertDescription>
      {resolving && (
        <ResolveClientRemarkDialog
          remark={resolving}
          open={!!resolving}
          onOpenChange={(next) => {
            if (!next) setResolving(null);
          }}
        />
      )}
    </Alert>
  );
}
