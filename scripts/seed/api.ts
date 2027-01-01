/**
 * The few records only the backend can write. Vendor account numbers are
 * encrypted with its key, so they are posted to its API instead of inserted.
 */
import { createHash, randomBytes } from 'node:crypto';

function seedPassword(): string {
  const password = process.env.SEED_PASSWORD;
  if (!password) {
    throw new Error('Set SEED_PASSWORD to the local Keycloak password.');
  }
  return password;
}

const API = process.env.SEED_API_URL ?? 'http://localhost:8081/api/v1';
const REALM =
  process.env.SEED_KEYCLOAK_REALM_URL ??
  'http://localhost:8180/realms/echno-realm';
/** The backend's own local-development client and account. */
const CLIENT = 'echno-web-local';
const REDIRECT = 'http://localhost:3000/';

for (const url of [API, REALM]) {
  if (!['localhost', '127.0.0.1'].includes(new URL(url).hostname)) {
    throw new Error(`Refusing to seed: ${url} is not on this computer.`);
  }
}

async function signIn(): Promise<string> {
  const verifier = randomBytes(32).toString('base64url');
  const challenge = createHash('sha256').update(verifier).digest('base64url');
  const page = await fetch(
    `${REALM}/protocol/openid-connect/auth?${new URLSearchParams({
      client_id: CLIENT,
      redirect_uri: REDIRECT,
      response_type: 'code',
      scope: 'openid',
      code_challenge: challenge,
      code_challenge_method: 'S256',
    })}`
  );
  const form = /action="([^"]+)"/.exec(await page.text())?.[1];
  if (!form) throw new Error(`no sign-in form (${page.status})`);
  const cookie = page.headers
    .getSetCookie()
    .map((c) => c.split(';')[0])
    .join('; ');
  const answer = await fetch(form.replaceAll('&amp;', '&'), {
    method: 'POST',
    redirect: 'manual',
    headers: { cookie },
    body: new URLSearchParams({
      username: process.env.SEED_USERNAME ?? 'echno-local-dev',
      password: seedPassword(),
    }),
  });
  const code = new URL(
    answer.headers.get('location') ?? REDIRECT
  ).searchParams.get('code');
  if (!code) throw new Error('the local account could not sign in');
  const token = await fetch(`${REALM}/protocol/openid-connect/token`, {
    method: 'POST',
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      client_id: CLIENT,
      redirect_uri: REDIRECT,
      code,
      code_verifier: verifier,
    }),
  });
  const { access_token } = (await token.json()) as { access_token?: string };
  if (!access_token) throw new Error(`no token (${token.status})`);
  return access_token;
}

/** Gives each vendor a bank account. Returns how many were added. */
export async function addVendorBankAccounts(
  organizationId: number,
  vendors: { id: number; name: string }[]
): Promise<number> {
  const token = await signIn();
  let added = 0;
  for (const vendor of vendors) {
    const response = await fetch(
      `${API}/vendors/web/${vendor.id}/bank-accounts`,
      {
        method: 'POST',
        headers: {
          authorization: `Bearer ${token}`,
          'content-type': 'application/json',
          'X-Organization-Id': String(organizationId),
        },
        body: JSON.stringify({
          bankName: 'Coastal Bank',
          accountNumber: `7770000${vendor.id}`,
          ifscCode: 'TEST0000001',
          accountHolderName: vendor.name,
          isDefault: true,
        }),
      }
    );
    if (!response.ok) {
      const detail = await response.text();
      throw new Error(`${response.status} ${detail.slice(0, 200)}`);
    }
    added++;
  }
  return added;
}
