'use client';

import type { KeyboardEvent, MouseEvent } from 'react';
import { useRef, useState } from 'react';

type RowId = number | string;

interface Selection<Id> {
  anchor?: Id;
  keyboardRange?: { checked: boolean; previous: Id[] };
  scope: string;
  selected: Id[];
}

function updateRange<Id>(selected: Id[], range: Id[], checked: boolean) {
  if (checked) return [...new Set([...selected, ...range])];
  return selected.filter((id) => !range.includes(id));
}

/**
 * Supply selectable IDs in display order and a key for the page, sort and
 * filters. The key also resets the anchor when those controls leave the exact
 * same rows visible.
 */
export function useRowSelection<Id extends RowId>(
  orderedIds: readonly (Id | null | undefined)[],
  viewKey = '',
  preserveHidden = false
) {
  const ids = orderedIds.filter((id): id is Id => id != null);
  const scope = JSON.stringify([viewKey, ids]);
  const [stored, setSelection] = useState<Selection<Id>>({
    scope,
    selected: [],
  });
  const checkboxes = useRef(new Map<Id, HTMLButtonElement>());

  let selection = stored;
  if (stored.scope !== scope) {
    selection = {
      scope,
      selected: preserveHidden
        ? stored.selected
        : stored.selected.filter((id) => ids.includes(id)),
    };
    setSelection(selection);
  }

  const { selected } = selection;
  const pageCount = ids.filter((id) => selected.includes(id)).length;
  const checked: boolean | 'indeterminate' =
    pageCount === 0 ? false : pageCount === ids.length || 'indeterminate';

  function replace(update: Id[] | ((previous: Id[]) => Id[])) {
    setSelection((previous) => {
      if (previous.scope !== scope) return previous;
      const next =
        typeof update === 'function' ? update(previous.selected) : update;
      return {
        scope,
        selected: [...new Set(next)].filter(
          (id) => preserveHidden || ids.includes(id)
        ),
      };
    });
  }

  function rangeBetween(anchor: Id, id: Id) {
    const from = ids.indexOf(anchor);
    const to = ids.indexOf(id);
    return ids.slice(Math.min(from, to), Math.max(from, to) + 1);
  }

  function toggle(id: Id, extend = false) {
    if (!ids.includes(id)) return;
    setSelection((previous) => ({
      anchor: id,
      scope,
      selected: updateRange(
        previous.selected,
        extend ? rangeBetween(previous.anchor ?? id, id) : [id],
        !previous.selected.includes(id)
      ),
    }));
  }

  function extendFrom(id: Id, next: Id) {
    setSelection((previous) => {
      const anchor = previous.anchor ?? id;
      const keyboardRange = previous.keyboardRange ?? {
        checked: !previous.selected.includes(next),
        previous: previous.selected,
      };
      return {
        anchor,
        keyboardRange,
        scope,
        selected: updateRange(
          keyboardRange.previous,
          rangeBetween(anchor, next),
          keyboardRange.checked
        ),
      };
    });
  }

  function rowProps(id: Id | null | undefined) {
    return {
      checked: id != null && selected.includes(id),
      disabled: id == null || !ids.includes(id),
      onClick(event: MouseEvent<HTMLButtonElement>) {
        event.stopPropagation();
        if (id == null || !ids.includes(id)) return;
        toggle(id, event.shiftKey || event.altKey);
      },
      onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
        if (event.key === ' ' || event.key === 'Enter') event.stopPropagation();
        if (!event.shiftKey || id == null) return;

        if (event.key === ' ') {
          event.preventDefault();
          if (!event.repeat) toggle(id, true);
          return;
        }

        if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
          event.preventDefault();
          event.stopPropagation();
          const next =
            ids[ids.indexOf(id) + (event.key === 'ArrowUp' ? -1 : 1)];
          if (next != null) {
            extendFrom(id, next);
            checkboxes.current.get(next)?.focus();
          }
        }
      },
      onMouseDown(event: MouseEvent<HTMLButtonElement>) {
        if (event.shiftKey || event.altKey) {
          event.preventDefault();
          event.currentTarget.focus({ preventScroll: true });
        }
      },
      ref(element: HTMLButtonElement | null) {
        if (id == null) return;
        if (element) checkboxes.current.set(id, element);
        else checkboxes.current.delete(id);
      },
    };
  }

  return {
    clear: () => replace([]),
    extendFrom,
    headerProps: {
      checked,
      disabled: ids.length === 0,
      onCheckedChange: (value: boolean | 'indeterminate') =>
        replace((previous) => updateRange(previous, ids, value === true)),
    },
    replace,
    rowProps,
    selected,
    toggle,
  };
}
