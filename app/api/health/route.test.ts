import { afterEach, describe, expect, test } from 'bun:test';

import { GET } from '@/app/api/health/route';

/**
 * The health check judges a stack only on what its own sign-in provider needs,
 * so a WorkOS stack with no Keycloak or NextAuth variables is still healthy.
 */

const KEYCLOAK_ENV = {
  KEYCLOAK_ISSUER: 'https://auth.example.test/realms/echno',
  KEYCLOAK_ID: 'echno-frontend',
  NEXTAUTH_SECRET: 'x'.repeat(40),
  NEXTAUTH_URL: 'https://ui.example.test',
};

const WORKOS_ENV = {
  WORKOS_API_KEY: 'placeholder',
  WORKOS_CLIENT_ID: 'client_placeholder',
  WORKOS_COOKIE_PASSWORD: 'x'.repeat(40),
  NEXT_PUBLIC_WORKOS_REDIRECT_URI: 'https://ui.example.test/callback',
  WORKOS_ISSUER: 'https://api.workos.com/user_management/client_placeholder',
  ECHNO_SESSION_ACTIVITY_SECRET: 'x'.repeat(40),
};

const TOUCHED = [
  'AUTH_PROVIDER',
  'REDIS_URL',
  ...Object.keys(KEYCLOAK_ENV),
  ...Object.keys(WORKOS_ENV),
];
const saved = Object.fromEntries(
  TOUCHED.map((name) => [name, process.env[name]])
);

function setEnv(values: Record<string, string>) {
  for (const name of TOUCHED) delete process.env[name];
  Object.assign(process.env, values);
}

async function health() {
  const response = await GET();
  return { status: response.status, body: await response.json() };
}

afterEach(() => {
  for (const [name, value] of Object.entries(saved)) {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
});

describe('GET /api/health under Keycloak', () => {
  test('is healthy with the Keycloak and NextAuth variables', async () => {
    setEnv(KEYCLOAK_ENV);
    const { status, body } = await health();
    expect(status).toBe(200);
    expect(body.status).toBe('healthy');
    expect(body.checks.environment.authProvider).toBe('keycloak');
    expect(body.checks.environment.hasAuthConfig).toBe(true);
  });

  test('is unhealthy without them, even with every WorkOS variable set', async () => {
    setEnv(WORKOS_ENV);
    const { status, body } = await health();
    expect(status).toBe(503);
    expect(body.checks.environment.status).toBe('error');
  });
});

describe('GET /api/health under WorkOS', () => {
  test('is healthy with the WorkOS variables and no Keycloak or NextAuth ones', async () => {
    setEnv({ ...WORKOS_ENV, AUTH_PROVIDER: 'workos' });
    const { status, body } = await health();
    expect(status).toBe(200);
    expect(body.status).toBe('healthy');
    expect(body.checks.environment.authProvider).toBe('workos');
    expect(body.checks.environment.hasAuthConfig).toBe(true);
  });

  test('is unhealthy when a WorkOS variable is missing', async () => {
    const { WORKOS_ISSUER: _omitted, ...rest } = WORKOS_ENV;
    setEnv({ ...KEYCLOAK_ENV, ...rest, AUTH_PROVIDER: 'workos' });
    const { status, body } = await health();
    expect(status).toBe(503);
    expect(body.checks.environment.hasAuthConfig).toBe(false);
  });
});

test('an unknown AUTH_PROVIDER is unhealthy', async () => {
  setEnv({ ...KEYCLOAK_ENV, AUTH_PROVIDER: 'auth0' });
  const { status, body } = await health();
  expect(status).toBe(503);
  expect(body.checks.environment.authProvider).toBe('invalid');
});
