'use client';

import { Users } from 'lucide-react';
import { getErrorMessage, getErrorTitle } from '@tornotron/echno-core';
import { useSetAttachmentSharing } from '@tornotron/echno-core/attachment/hooks';
import type { Attachment } from '@tornotron/echno-core/attachment/types';
import { Button } from '@/components/shadcn/button';
import { useCan } from '@/hooks/use-can';
import { toast } from '@/lib/styles/toast-styles';
import { cn } from '@/lib/utils/index';
import { DOCUMENT_SHARING_ACCESS } from '@/nav/access/roles';

interface ShareWithClientToggleProps {
  attachment: Attachment;
  className?: string;
}

/**
 * Marks a project file "Shared with Client". A client or owner of the project
 * sees only the files marked so (echno-backend #1144). Staff, who hold
 * `documents:edit`, can switch it; anyone else only sees the mark on a shared
 * file.
 */
export function ShareWithClientToggle({
  attachment,
  className,
}: ShareWithClientToggleProps) {
  const { allowed: canShare } = useCan(DOCUMENT_SHARING_ACCESS);
  const sharing = useSetAttachmentSharing();
  const shared = attachment.sharedWithClient === true;
  const label = shared ? 'Shared with Client' : 'Not shared with Client';

  if (!canShare) {
    if (!shared) return null;
    return (
      <span
        className={cn(
          'flex h-6 w-6 items-center justify-center rounded-sm bg-emerald-600/90',
          className
        )}
        title={label}
        aria-label={label}
      >
        <Users className="h-3 w-3 text-white" />
      </span>
    );
  }

  const toggle = () =>
    sharing.mutate(
      { id: attachment.id, sharedWithClient: !shared },
      {
        onSuccess: () =>
          toast.success(shared ? 'Stopped Sharing' : 'Shared with Client', {
            description: shared
              ? `${attachment.fileName} is no longer visible to the client.`
              : `The client can now see ${attachment.fileName}.`,
          }),
        onError: (error) =>
          toast.error(getErrorTitle(error, 'Failed to Change Sharing'), {
            description: getErrorMessage(error),
          }),
      }
    );

  return (
    <Button
      variant="ghost"
      size="icon"
      type="button"
      disabled={sharing.isPending}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggle();
      }}
      className={cn(
        'h-6 w-6',
        shared
          ? 'bg-emerald-600/90 hover:bg-emerald-700'
          : 'bg-zinc-500/80 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 hover:bg-zinc-600 focus-visible:opacity-100',
        className
      )}
      title={
        shared
          ? 'Shared with Client: click to stop sharing'
          : 'Share with Client'
      }
      aria-label={
        shared
          ? `Stop sharing ${attachment.fileName} with the client`
          : `Share ${attachment.fileName} with the client`
      }
      aria-pressed={shared}
    >
      <Users className="h-3 w-3 text-white" />
    </Button>
  );
}
