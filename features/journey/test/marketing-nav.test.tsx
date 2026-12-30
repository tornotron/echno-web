import { afterEach, describe, expect, mock, test } from 'bun:test';
import { createElement } from 'react';
import { cleanup, render } from '@testing-library/react';

// next/image resolves its src against an origin happy-dom does not give it.
mock.module('next/image', () => ({
  default: ({ alt }: { alt: string }) =>
    createElement('img', { alt, src: 'logo.svg' }),
}));

// Neither is under test, and both need app-level providers.
mock.module('@/components/common/auth-button', () => ({
  AuthButton: () => null,
}));
mock.module('@/components/common/theme-toggle', () => ({
  ThemeToggle: () => null,
}));

const { MarketingNav } =
  await import('@/features/home/components/marketing-nav');

afterEach(cleanup);

describe('marketing nav', () => {
  test('links to the rover journey', () => {
    const { getByRole } = render(createElement(MarketingNav));
    expect(getByRole('link', { name: 'Journey' }).getAttribute('href')).toBe(
      '/journey'
    );
  });
});
