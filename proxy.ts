import { authProxy } from '@/lib/auth/server';
import type { NextResponse } from 'next/server';
import { logger } from '@/lib/logger';
import { buildCsp } from '@/lib/csp';

const isDev = process.env.NODE_ENV !== 'production';

const MARKETING_PATHS = new Set([
  '/',
  '/about',
  '/features',
  '/plans',
  '/contact',
]);

// `/journey` is left out on purpose: it is a product demo that signed-in users
// (the team, and people shown it in a meeting) open too, so it must not bounce
// them to the dashboard. Anonymous visitors reach it through pass-through.

/**
 * Auth middleware + Content-Security-Policy.
 *
 * Enforces authentication and session-state routing, and sets the CSP (with the
 * script nonce above) on every document response. Authorization (what a user is
 * allowed to do) is the backend's job and the frontend's role system; this layer
 * only decides which page tree the request belongs in.
 *
 * Flow (top to bottom, first match wins):
 *   1. Session error  → bounce to home with error param.
 *   2. Anonymous on protected route → bounce to home with callback.
 *   3. Authenticated on marketing route (no error param) → forward to dashboard.
 *   4. Otherwise pass through (with the nonce set on the forwarded request so Next
 *      can stamp its scripts).
 *
 * The matcher (below) excludes API routes, so the BFF proxy path is never made to
 * decrypt the session cookie here; it resolves auth itself.
 *
 * The session is read by the provider `AUTH_PROVIDER` names, in `authProxy`, and
 * every response is built through `respond` so the provider can attach its own
 * headers (under WorkOS, a refreshed session cookie). Under Keycloak those are
 * plain `NextResponse.next` and `NextResponse.redirect`, as before.
 */
export default authProxy((req, session, respond) => {
  const { pathname } = req.nextUrl;
  const isLoggedIn = session.signedIn;
  const sessionError = session.error;
  const hasErrorParam = req.nextUrl.searchParams.has('error');

  const { nonce, policy } = buildCsp();
  const withCsp = (res: NextResponse) => {
    res.headers.set('content-security-policy', policy);
    return res;
  };
  // Pass the request through, forwarding the nonce so Next.js stamps its scripts.
  const passThrough = () =>
    withCsp(
      respond.next({ 'x-nonce': nonce, 'content-security-policy': policy })
    );

  // 1. Session errors (expired refresh, revoked session, idle past the
  //    deadline) → home with error. Home itself is allowed through so it can
  //    render the error toast. The idle case reuses the SessionExpired param
  //    rather than adding a third: it is the same ending to the user, and the
  //    distinction only matters in the logs.
  if (
    sessionError === 'RefreshAccessTokenError' ||
    sessionError === 'SessionRevoked' ||
    sessionError === 'SessionIdleTimeout'
  ) {
    if (pathname === '/') {
      return passThrough();
    }

    const url = new URL('/', req.url);
    url.searchParams.set(
      'error',
      sessionError === 'SessionRevoked' ? 'session_revoked' : 'SessionExpired'
    );
    if (isDev) {
      logger.debug('Middleware: redirecting on session error', {
        pathname,
        error: sessionError,
      });
    }
    return withCsp(respond.redirect(url));
  }

  // 2. Anonymous user trying to reach a protected area → login (home) with callback.
  const isProtected =
    pathname.startsWith('/users/dashboard') || pathname.startsWith('/profile');
  if (!isLoggedIn && isProtected) {
    const url = new URL('/', req.url);
    url.searchParams.set('callbackUrl', pathname);
    return withCsp(respond.redirect(url));
  }

  // 3. Authenticated user on a marketing page → straight to dashboard.
  //    Skip only on `/` when ?error= is present so the home page can show the
  //    toast. Other marketing routes have no toast handler, so a ?error= there
  //    must not bypass the redirect.
  if (
    isLoggedIn &&
    MARKETING_PATHS.has(pathname) &&
    !(pathname === '/' && hasErrorParam)
  ) {
    return withCsp(respond.redirect(new URL('/users/dashboard', req.url)));
  }

  // 4. Pass through.
  return passThrough();
});

/**
 * Matcher: every document request, so the CSP is set app-wide (matching the
 * previous static header). API routes and Next's static assets are excluded -
 * the BFF at `/api/v1/*` resolves auth itself, and decrypting the session cookie
 * for every backend proxy call would add latency to the hottest path. Prefetches
 * are excluded so a cached prefetch response cannot carry a stale nonce.
 */
export const config = {
  matcher: [
    {
      source: '/((?!api|_next/static|_next/image|favicon.ico).*)',
      missing: [
        { type: 'header', key: 'next-router-prefetch' },
        { type: 'header', key: 'purpose', value: 'prefetch' },
      ],
    },
  ],
};
