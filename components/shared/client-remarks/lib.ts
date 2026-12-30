import {
  ClientRemarkItemType,
  clientRemarkItemTypeLabels,
  type ClientRemark,
} from '@tornotron/echno-core/client-remarks/types';

/** The noun a screen uses for each kind of item, in lower case. */
export function itemNoun(itemType: ClientRemarkItemType): string {
  return clientRemarkItemTypeLabels[itemType].toLowerCase();
}

/**
 * The tooltip on an edit or add action held by open remarks: names the oldest
 * one and says how to lift the hold. `null` when nothing is held.
 */
export function holdMessage(
  itemType: ClientRemarkItemType,
  open: readonly ClientRemark[]
): string | null {
  if (open.length === 0) {
    return null;
  }
  const oldest = open.toSorted((a, b) =>
    (a.createdAt ?? '').localeCompare(b.createdAt ?? '')
  )[0];
  const from = oldest.authorName ? ` from ${oldest.authorName}` : '';
  const more =
    open.length > 1
      ? ` (and ${open.length - 1} more open remark${open.length > 2 ? 's' : ''})`
      : '';
  const noun = itemNoun(itemType);
  return `This ${noun} has an open client remark${from}${more}. Resolve it with a note before changing or adding to the ${noun}.`;
}

/**
 * Whether the caller may resolve this remark: they hold the resolve grant and
 * either the remark went to them or they may change the item. The server
 * makes the same check; this only decides whether to offer the button.
 */
export function mayResolve(
  remark: Pick<ClientRemark, 'routedToMe'>,
  canResolve: boolean,
  canEditItem: boolean
): boolean {
  return canResolve && (remark.routedToMe || canEditItem);
}

/** Trims a note and says whether it is enough to resolve with. */
export function usableNote(note: string): string | null {
  const trimmed = note.trim();
  return trimmed.length > 0 ? trimmed : null;
}
