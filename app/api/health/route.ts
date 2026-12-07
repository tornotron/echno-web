/**
 * Health Check Endpoint
 *
 * Returns comprehensive system health status:
 * - API availability
 * - Session revocation store status
 * - Redis connectivity (if configured)
 * - Environment configuration for the active sign-in provider (AUTH_PROVIDER)
 *
 * Public endpoint - no authentication required
 * Used by load balancers, monitoring systems, and ops teams
 */

import { NextResponse } from 'next/server';
import { missingAuthEnvVars } from '@/config/auth-config';
import { type AuthProviderName, getAuthProvider } from '@/lib/auth/provider';
import {
  getRedisStatus,
  getRevokedSessionCount,
} from '@/lib/auth/session-revocation';

// Force dynamic rendering and prevent cookie/auth processing
export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * GET
 *
 * Health-check endpoint used by load balancers and monitoring systems.
 * Returns a JSON object with a top-level `status` (healthy|degraded|unhealthy),
 * subsystem checks, and runtime metadata. This endpoint is intentionally
 * public and lightweight.
 *
 * Response shape (partial):
 * {
 *   status: 'healthy'|'degraded'|'unhealthy',
 *   timestamp: string,
 *   uptime: number,
 *   checks: { api: {...}, sessionStore: {...}, environment: {...} }
 * }
 *
 * Status codes:
 * - 200 for healthy or degraded
 * - 503 for unhealthy
 */
export async function GET() {
  try {
    const startTime = Date.now();

    // Check session store health
    const redisStatus = getRedisStatus();
    const revokedCount = getRevokedSessionCount();

    // Check only what the active sign-in provider needs: Keycloak and NextAuth
    // under keycloak, the AuthKit variables under workos. An unknown
    // AUTH_PROVIDER counts as missing configuration.
    let authProvider: AuthProviderName | 'invalid';
    let hasAuthConfig: boolean;
    try {
      authProvider = getAuthProvider();
      hasAuthConfig = missingAuthEnvVars(authProvider).length === 0;
    } catch {
      authProvider = 'invalid';
      hasAuthConfig = false;
    }

    // Determine overall status
    let overallStatus: 'healthy' | 'degraded' | 'unhealthy' = 'healthy';

    // Degraded if Redis is configured but unavailable
    if (process.env.REDIS_URL && !redisStatus.available) {
      overallStatus = 'degraded';
    }

    // Unhealthy if critical config is missing
    if (!hasAuthConfig) {
      overallStatus = 'unhealthy';
    }

    const response = {
      status: overallStatus,
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      checks: {
        api: {
          status: 'ok',
          message: 'API is responding',
        },
        sessionStore: {
          status: redisStatus.available
            ? 'ok'
            : process.env.REDIS_URL
              ? 'degraded'
              : 'ok',
          mode: redisStatus.mode,
          revokedCount,
          redisAvailable: redisStatus.available,
        },
        environment: {
          status: hasAuthConfig ? 'ok' : 'error',
          nodeEnv: process.env.NODE_ENV || 'unknown',
          authProvider,
          hasAuthConfig,
        },
      },
    };

    const statusCode =
      overallStatus === 'healthy'
        ? 200
        : overallStatus === 'degraded'
          ? 200
          : 503;

    return NextResponse.json(response, {
      status: statusCode,
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate',
        'X-Response-Time': `${Date.now() - startTime}ms`,
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        status: 'unhealthy',
        timestamp: new Date().toISOString(),
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 503 }
    );
  }
}
