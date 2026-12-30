import { afterEach, describe, expect, mock, test } from 'bun:test';
import { cleanup, render } from '@testing-library/react';

let pathname = '/';
mock.module('next/navigation', () => ({
  usePathname: () => pathname,
  useSearchParams: () => new URLSearchParams(),
}));

const { Breadcrumbs } = await import('./breadcrumbs');

afterEach(cleanup);

const hrefs = (container: HTMLElement) =>
  [...container.querySelectorAll('a')].map((a) => a.getAttribute('href'));

describe('Breadcrumbs on a billing project page', () => {
  test('shows Projects as text, not a link to a missing page', () => {
    pathname = '/users/dashboard/inspections/billing/projects/5';

    const { container, getAllByText } = render(<Breadcrumbs />);

    expect(getAllByText('Projects').length).toBeGreaterThan(0);
    expect(hrefs(container)).not.toContain(
      '/users/dashboard/inspections/billing/projects'
    );
    expect(hrefs(container)).toContain('/users/dashboard/inspections/billing');
  });
});
