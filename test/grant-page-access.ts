/**
 * For a page test that is about what the page does once it is open: passes
 * every permission gate. Call it before importing the page. The real hook is
 * put back when the file's tests are done.
 */
import { afterAll, mock } from 'bun:test';
import * as realUseCan from '@/hooks/use-can';

export function grantPageAccess(): void {
  const original = { ...realUseCan };
  mock.module('@/hooks/use-can', () => ({
    useCan: () => ({ allowed: true, isLoading: false }),
  }));
  afterAll(() => {
    mock.module('@/hooks/use-can', () => original);
  });
}
