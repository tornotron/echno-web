/**
 * Which organization a session works in, and how it follows a change.
 *
 * The BFF sends the session's organization as `X-Organization-Id` on every backend call. It is
 * read from the backend (`GET /user/web`, the user's `defaultOrganizationId`) when the person signs
 * in, and stored in the session cookie: the Auth.js JWT under Keycloak, the activity cookie under
 * WorkOS. Until now nothing read it again, so choosing another default organization, or creating or
 * joining one, changed what the backend stored and left every request going to the old one until
 * the person signed in again.
 *
 * `update(ORGANIZATION_SYNC)` asks the server to read it again. The server takes the organization
 * from the backend with the session's own token, never from the browser, so the request can only
 * bring the session in line with what the backend already holds for this person. The read itself
 * is `fetchDefaultOrganizationId` in `lib/auth/default-organization.ts`, which is server only.
 */
/** The session `update()` payload that asks the server to read the organization again. */
export const ORGANIZATION_SYNC = { organizationSync: true } as const;

/** Whether an `update()` payload is {@link ORGANIZATION_SYNC}. */
export function isOrganizationSync(payload: unknown): boolean {
  return (
    typeof payload === 'object' &&
    payload !== null &&
    (payload as { organizationSync?: unknown }).organizationSync === true
  );
}

/** What {@link organizationSyncAttempt} looks at. */
export interface OrganizationSyncState {
  authenticated: boolean;
  /** The organization the session sends, `''` for none. */
  sessionOrganization: string;
  /** The person's saved default from their profile, `''` for none, `undefined` until it loads. */
  profileOrganization: string | undefined;
  /** When the profile was last read, which tells one read of it from the next. */
  profileReadAt: number;
  /** The attempt made last, if any. */
  lastAttempt: string | null;
}

/**
 * Whether the session should be asked to read its organization again, and under what key.
 *
 * Yes when the profile and the session disagree, at most once for each read of the profile. A
 * change is usually seen twice, first as the optimistic update and then as the saved profile, and
 * the second attempt is the one that finds the backend already saved. A disagreement that the
 * server cannot resolve is therefore retried only when the profile is read again, never in a loop.
 *
 * @returns the key to record for the attempt, or null for no attempt.
 */
export function organizationSyncAttempt(
  state: OrganizationSyncState
): string | null {
  if (!state.authenticated || state.profileOrganization === undefined) {
    return null;
  }
  if (state.profileOrganization === state.sessionOrganization) return null;
  const attempt = `${state.profileOrganization}@${state.profileReadAt}`;
  return attempt === state.lastAttempt ? null : attempt;
}
