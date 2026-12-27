import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/lib/logger';

/** Matches the backend's cap on one enquiry. */
const MAX_BODY_BYTES = 16 * 1024;

const TIMEOUT_MS = 15_000;

const FAILED = 'We could not send your message. Please try again later.';

const REFUSALS: Record<number, string> = {
  400: 'Please check the details you entered and try again.',
  413: 'Your message is too long.',
  429: 'Too many messages from your connection. Please try again later.',
};

type Field =
  'name' | 'email' | 'company' | 'subject' | 'teamSize' | 'message' | 'website';

const FIELDS: Field[] = [
  'name',
  'email',
  'company',
  'subject',
  'teamSize',
  'message',
  'website',
];

function refusal(status: number, error: string): NextResponse {
  return NextResponse.json({ error }, { status });
}

/**
 * Passes a public form submission to the backend, which validates, stores and
 * emails it. Success is reported only when the backend has accepted it.
 */
export async function forwardEnquiry(
  request: NextRequest,
  type: 'contact' | 'demo'
): Promise<NextResponse> {
  let raw: string;
  try {
    raw = await request.text();
  } catch {
    return refusal(400, REFUSALS[400]);
  }
  if (new TextEncoder().encode(raw).length > MAX_BODY_BYTES) {
    return refusal(413, REFUSALS[413]);
  }

  let input: Record<string, unknown>;
  try {
    input = JSON.parse(raw);
    if (!input || typeof input !== 'object') throw new Error('not an object');
  } catch {
    return refusal(400, REFUSALS[400]);
  }

  const enquiry: Record<string, string> = { type };
  for (const field of FIELDS) {
    const value = input[field];
    if (typeof value === 'string') enquiry[field] = value;
  }

  const headers: Record<string, string> = {
    'content-type': 'application/json',
  };
  // The backend rate limits by the visitor's address, which only this server sees.
  const address =
    request.headers.get('cf-connecting-ip') ??
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  if (address) headers['cf-connecting-ip'] = address;

  try {
    const response = await fetch(
      `${process.env.BACKEND_API_URL}/public/enquiries`,
      {
        method: 'POST',
        headers,
        body: JSON.stringify(enquiry),
        cache: 'no-store',
        signal: AbortSignal.timeout(TIMEOUT_MS),
      }
    );
    if (response.ok) {
      return NextResponse.json({ success: true });
    }
    logger.error('Enquiry refused by the backend', `HTTP ${response.status}`, {
      type,
    });
    const known = REFUSALS[response.status];
    return known ? refusal(response.status, known) : refusal(502, FAILED);
  } catch (error) {
    logger.error('Enquiry could not reach the backend', error, { type });
    return refusal(502, FAILED);
  }
}
