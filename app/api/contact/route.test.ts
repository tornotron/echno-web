import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';
import { NextRequest } from 'next/server';

import { POST as contact } from '@/app/api/contact/route';
import { POST as demo } from '@/app/api/demo/route';

const realFetch = globalThis.fetch;
const realBackend = process.env.BACKEND_API_URL;
let sent: { url: string; init: RequestInit }[] = [];
let answer: () => Response;

beforeEach(() => {
  sent = [];
  answer = () => new Response(null, { status: 202 });
  process.env.BACKEND_API_URL = 'http://backend.test/api/v1';
  globalThis.fetch = mock(async (url: string, init: RequestInit) => {
    sent.push({ url, init });
    return answer();
  }) as unknown as typeof fetch;
});

afterEach(() => {
  globalThis.fetch = realFetch;
  if (realBackend === undefined) delete process.env.BACKEND_API_URL;
  else process.env.BACKEND_API_URL = realBackend;
});

const request = (body: unknown, headers: Record<string, string> = {}) =>
  new NextRequest('http://web.test/api/contact', {
    method: 'POST',
    headers,
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

const enquiry = {
  name: 'Visitor',
  email: 'visitor@example.com',
  company: 'Example',
  message: 'Hello',
  website: '',
};

describe('public enquiry routes', () => {
  test('a contact submission goes to the backend with the visitor address', async () => {
    const response = await contact(
      request(
        { ...enquiry, type: 'demo', admin: true },
        { 'cf-connecting-ip': '203.0.113.9' }
      )
    );

    expect(response.status).toBe(200);
    expect(sent).toHaveLength(1);
    expect(sent[0].url).toBe('http://backend.test/api/v1/public/enquiries');
    expect(JSON.parse(sent[0].init.body as string)).toEqual({
      type: 'contact',
      ...enquiry,
    });
    expect(
      (sent[0].init.headers as Record<string, string>)['cf-connecting-ip']
    ).toBe('203.0.113.9');
  });

  test('a demo submission is marked as one', async () => {
    await demo(request({ ...enquiry, teamSize: '1-10' }));

    expect(JSON.parse(sent[0].init.body as string)).toMatchObject({
      type: 'demo',
      teamSize: '1-10',
    });
  });

  test.each([
    [400, 400],
    [429, 429],
    [500, 502],
    [401, 502],
  ])('a backend %i is shown to the visitor as %i', async (from, to) => {
    answer = () => new Response(null, { status: from });

    const response = await contact(request(enquiry));

    expect(response.status).toBe(to);
    const body = await response.json();
    expect(body.error).toBeTruthy();
  });

  test('an unreachable backend is an error, never success', async () => {
    answer = () => {
      throw new Error('connection refused');
    };

    const response = await contact(request(enquiry));

    expect(response.status).toBe(502);
  });

  test('an oversized or unreadable body is not forwarded', async () => {
    const big = await contact(
      request({ ...enquiry, message: 'x'.repeat(20_000) })
    );
    const broken = await contact(request('{'));

    expect(big.status).toBe(413);
    expect(broken.status).toBe(400);
    expect(sent).toHaveLength(0);
  });
});
