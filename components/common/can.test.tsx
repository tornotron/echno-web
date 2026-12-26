import { afterAll, afterEach, describe, expect, mock, test } from 'bun:test';
import { cleanup, render } from '@testing-library/react';
import { PROJECT_EDIT_ACCESS } from '@/nav/access/roles';

let gate = { allowed: false, isLoading: false };

import * as realUseCan from '@/hooks/use-can';

// Copied before mocking, so the real hook is back for the files after this one.
const original = { ...realUseCan };

mock.module('@/hooks/use-can', () => ({ useCan: () => gate }));
afterAll(() => {
  mock.module('@/hooks/use-can', () => original);
});

const { Can, GatedLink } = await import('./can');

afterEach(cleanup);

const view = () =>
  render(
    <>
      <Can config={PROJECT_EDIT_ACCESS}>
        <button type="button">Edit Project</button>
      </Can>
      <GatedLink
        config={PROJECT_EDIT_ACCESS}
        href="/somewhere"
        className="text-blue-600 hover:underline"
      >
        PO-1
      </GatedLink>
    </>
  );

describe('entry points to gated pages', () => {
  test('are offered to a reader who passes the gate', () => {
    gate = { allowed: true, isLoading: false };
    const screen = view();
    expect(screen.getByRole('button', { name: 'Edit Project' })).toBeDefined();
    expect(screen.getByRole('link', { name: 'PO-1' })).toBeDefined();
  });

  test('are left out for a refused reader, keeping the text', () => {
    gate = { allowed: false, isLoading: false };
    const screen = view();
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.getByText('PO-1').className).toBe('');
  });

  test('are held back while the access loads', () => {
    gate = { allowed: true, isLoading: true };
    const screen = view();
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByRole('link')).toBeNull();
  });
});
