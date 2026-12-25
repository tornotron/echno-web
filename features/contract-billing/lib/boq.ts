import type { WbsActivity } from '@tornotron/echno-core/wbs/types';

/** One choice in the BOQ item dialog's schedule activity list. */
export interface BoqActivityOption {
  id: number;
  label: string;
}

/**
 * The schedule activities a BOQ item can link to: the project's leaf
 * activities, the ones progress is recorded against, in schedule order. An
 * item already linked to an activity outside that list (a parent, or one the
 * reader cannot see) keeps it as a choice, so saving the item unchanged does
 * not drop the link.
 */
export function boqActivityOptions(
  activities: WbsActivity[],
  linkedId?: number,
  linkedCode?: string
): BoqActivityOption[] {
  const options = activities
    .filter((a) => a.isLeaf)
    .map((a) => ({ id: a.id, label: `${a.wbsCode} ${a.title}` }));
  if (linkedId !== undefined && !options.some((o) => o.id === linkedId)) {
    const linked = activities.find((a) => a.id === linkedId);
    options.unshift({
      id: linkedId,
      label: linked
        ? `${linked.wbsCode} ${linked.title}`
        : (linkedCode ?? `Activity ${linkedId}`),
    });
  }
  return options;
}

/**
 * The position typed in the BOQ item dialog: undefined when left empty (a new
 * item takes the default, an edited one keeps its place), the number for a
 * whole number from 0 to 99999, and null for anything else.
 */
export function parsePosition(text: string): number | undefined | null {
  const trimmed = text.trim();
  if (trimmed === '') return undefined;
  if (!/^\d{1,5}$/.test(trimmed)) return null;
  return Number(trimmed);
}
