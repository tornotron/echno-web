import { TOKEN_REFRESH } from '@/lib/auth/constants';
import { logger } from '@/lib/logger';

/**
 * Reads the person's default organization from the backend with their token.
 *
 * This is the same `GET /user/web` the sign-in makes, and under WorkOS it is also the call that
 * links the account to its Echno user. A slow or failing backend must not stall the caller, so it
 * is bounded and its failure leaves the organization unset (`undefined`). A person with no default
 * yet reads as `''`, which is distinct: it is an answer, not a failure.
 */
export async function fetchDefaultOrganizationId(
  accessToken: string
): Promise<string | undefined> {
  const controller = new AbortController();
  const timeoutId = setTimeout(
    () => controller.abort(),
    TOKEN_REFRESH.USER_PROFILE_FETCH_TIMEOUT_MS
  );
  try {
    const res = await fetch(`${process.env.BACKEND_API_URL}/user/web`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      signal: controller.signal,
    });
    if (!res.ok) {
      logger.warn('Failed to fetch user profile for the organization', {
        status: res.status,
      });
      return undefined;
    }
    const userData = (await res.json()) as {
      defaultOrganizationId?: string | number | null;
    };
    return userData.defaultOrganizationId?.toString() ?? '';
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      logger.warn(
        'User profile fetch timed out; continuing without defaultOrganizationId',
        { timeoutMs: TOKEN_REFRESH.USER_PROFILE_FETCH_TIMEOUT_MS }
      );
    } else {
      logger.error('Error fetching user profile for the organization', error);
    }
    return undefined;
  } finally {
    clearTimeout(timeoutId);
  }
}
