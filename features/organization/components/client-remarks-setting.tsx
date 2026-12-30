'use client';

import { MessageSquareWarning } from 'lucide-react';
import {
  useClientRemarksSetting,
  useSetClientRemarksSetting,
} from '@tornotron/echno-core/client-remarks/hooks';
import { ApiError } from '@/lib/api/api-client';
import { useCan } from '@/hooks/use-can';
import { ORG_ADMIN_EDIT_ACCESS } from '@/nav/access/roles';
import { Badge } from '@/components/shadcn/badge';
import { Switch } from '@/components/shadcn/switch';
import { Skeleton } from '@/components/shadcn/skeleton';
import { toast } from '@/lib/styles/toast-styles';
import { userFacingErrorMessage } from '@/lib/utils/api-utils';

function isForbidden(error: unknown): boolean {
  return error instanceof ApiError && error.status === 403;
}

/**
 * Whether an open client remark holds its item: while on, staff cannot change
 * or add to a task, inspection or bill until the remark on it is resolved with
 * a note. On by default; an organization admin can turn it off, and the
 * remarks then reach the team without stopping their work.
 */
export function ClientRemarksSetting({
  organizationId,
}: {
  organizationId: number;
}) {
  const { allowed: mayChange, isLoading: rolesLoading } = useCan(
    ORG_ADMIN_EDIT_ACCESS
  );
  const setting = useClientRemarksSetting(organizationId);
  const save = useSetClientRemarksSetting();

  const current = setting.data?.blockChanges ?? true;
  const canChange = mayChange && !rolesLoading && setting.isSuccess;

  const onToggle = async (blockChanges: boolean) => {
    if (!canChange) return;
    try {
      await save.mutateAsync({ id: organizationId, data: { blockChanges } });
      toast.success(
        blockChanges
          ? 'Open client remarks now hold their items'
          : 'Open client remarks no longer hold their items'
      );
    } catch (error) {
      toast.error(
        userFacingErrorMessage(error, 'The setting could not be saved.')
      );
    }
  };

  return (
    <div
      data-testid="client-remarks-setting"
      className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          <p className="flex items-center gap-2 font-medium text-zinc-900 dark:text-zinc-100">
            <MessageSquareWarning className="h-4 w-4" />
            Hold items with an open client remark
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            When a client or owner leaves a remark on a task, inspection or
            bill, staff cannot change or add to that item until someone resolves
            the remark with a note. On by default. Turn it off to let remarks
            reach the team without stopping their work.
          </p>
        </div>
        {setting.isPending ? (
          <Skeleton className="h-6 w-11 rounded-full" />
        ) : setting.isError && isForbidden(setting.error) ? (
          <Badge variant="outline">Admin only</Badge>
        ) : setting.isError ? (
          <Badge variant="outline">Unavailable</Badge>
        ) : (
          <div className="flex items-center gap-2">
            <Badge variant={current ? 'default' : 'secondary'}>
              {current ? 'On' : 'Off'}
            </Badge>
            <Switch
              aria-label="Hold items with an open client remark"
              checked={current}
              disabled={!canChange || save.isPending}
              onCheckedChange={(next) => void onToggle(next)}
            />
          </div>
        )}
      </div>
    </div>
  );
}
