'use client';

import { useOpenItemClientRemarks } from '@tornotron/echno-core/client-remarks/hooks';
import type { ClientRemarkItemType } from '@tornotron/echno-core/client-remarks/types';
import { useCan } from '@/hooks/use-can';
import {
  CLIENT_REMARK_CREATE_ACCESS,
  CLIENT_REMARK_READ_ACCESS,
} from '@/nav/access/roles';
import { holdMessage } from './lib';

/**
 * The open client remarks on one item and the hold they put on its edit and
 * add actions. The list is read only by someone who may read remarks or
 * leave one; anyone else gets no hold here, and the server still refuses a
 * held write.
 */
export function useClientRemarkHold(
  itemType: ClientRemarkItemType,
  itemId: string | number | undefined | null
) {
  const { allowed: canRead } = useCan(CLIENT_REMARK_READ_ACCESS);
  const { allowed: canCreate } = useCan(CLIENT_REMARK_CREATE_ACCESS);
  const query = useOpenItemClientRemarks(itemType, itemId, {
    enabled: canRead || canCreate,
  });
  const open = query.data?.content ?? [];
  return {
    open,
    held: open.length > 0,
    message: holdMessage(itemType, open),
    isLoading: query.isLoading,
  };
}
