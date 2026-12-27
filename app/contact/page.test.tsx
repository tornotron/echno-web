import { afterAll, afterEach, describe, expect, mock, test } from 'bun:test';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import * as realNav from '@/features/home/components/marketing-nav';
import * as realFooter from '@/features/home/components/marketing-footer';

// The nav and footer render next/image, which the test DOM has no origin for.
// Put back afterwards so the stubs do not reach other test files.
const savedNav = { ...realNav };
const savedFooter = { ...realFooter };
mock.module('@/features/home/components/marketing-nav', () => ({
  MarketingNav: () => null,
}));
mock.module('@/features/home/components/marketing-footer', () => ({
  MarketingFooter: () => null,
}));
afterAll(() => {
  mock.module('@/features/home/components/marketing-nav', () => savedNav);
  mock.module('@/features/home/components/marketing-footer', () => savedFooter);
});

const { default: ContactPage } = await import('@/app/contact/page');

const realFetch = globalThis.fetch;

afterEach(() => {
  cleanup();
  globalThis.fetch = realFetch;
});

describe('contact form', () => {
  test('carries a honeypot and shows why a submission failed', async () => {
    let body: Record<string, string> = {};
    globalThis.fetch = (async (_: string, init: RequestInit) => {
      body = JSON.parse(init.body as string);
      return Response.json(
        { error: 'Please try again later.' },
        { status: 502 }
      );
    }) as unknown as typeof fetch;

    const view = render(<ContactPage />);
    fireEvent.submit(view.container.querySelector('form')!);

    await waitFor(() =>
      expect(view.getByRole('alert').textContent).toBe(
        'Please try again later.'
      )
    );
    expect(body.website).toBe('');
    expect(
      view.container.querySelector('input[name="website"]')
    ).not.toBeNull();
    expect(view.queryByText('Message Sent!')).toBeNull();
  });
});
