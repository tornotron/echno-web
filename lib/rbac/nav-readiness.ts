/**
 * Whether the navigation still lacks what it needs to say which entries the person may open.
 *
 * Entries are locked or open according to the person's role in the organization (read from their
 * employee record, which needs the profile first) and their access on the matrix. Drawing them
 * before those arrive draws everything locked and then unlocks it a moment later, which is the
 * flicker people saw after signing in and on every reload. Until then the navigation shows its
 * skeleton rows instead, as it already did while the module list loads.
 *
 * Only the first load holds it. Once an answer has arrived, a background refetch keeps showing the
 * answer it has, and a failed read is treated as answered so the menu is never stuck on a skeleton.
 */
export interface NavAccessState {
  /** The profile query is loading for the first time. */
  profileLoading: boolean;
  /** The employee-records query is loading for the first time. */
  rolesLoading: boolean;
  /** The person's employee record in the current organization, once found. */
  hasEmployee: boolean;
  /** The access-matrix query is loading for the first time. */
  accessLoading: boolean;
}

export function isNavAccessPending(state: NavAccessState): boolean {
  if (state.accessLoading) return true;
  return !state.hasEmployee && (state.profileLoading || state.rolesLoading);
}
