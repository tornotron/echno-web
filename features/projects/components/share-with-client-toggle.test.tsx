/**
 * A client or owner sees only the project files marked "Shared with Client"
 * (echno-backend #1144). Staff switch the mark on a file; anyone else only
 * sees it on a shared file.
 */
import { afterAll, afterEach, describe, expect, mock, test } from 'bun:test';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import type { Attachment } from '@tornotron/echno-core/attachment/types';
import * as realAttachmentHooks from '@tornotron/echno-core/attachment/hooks';
import * as realUseCan from '@/hooks/use-can';

let canShare = true;
type MutateOptions = { onSuccess?: () => void; onError?: (e: unknown) => void };
const mutateCalls: { variables: unknown; options: MutateOptions }[] = [];
const toasts: { kind: string; title: string }[] = [];

const realHooks = { ...realAttachmentHooks };
const realCan = { ...realUseCan };

mock.module('@/hooks/use-can', () => ({
  useCan: () => ({ allowed: canShare, isLoading: false }),
}));
mock.module('@tornotron/echno-core/attachment/hooks', () => ({
  ...realHooks,
  useSetAttachmentSharing: () => ({
    mutate: (variables: unknown, options: MutateOptions) =>
      mutateCalls.push({ variables, options }),
    isPending: false,
  }),
}));
mock.module('@/lib/styles/toast-styles', () => ({
  toast: {
    success: (title: string) => toasts.push({ kind: 'success', title }),
    error: (title: string) => toasts.push({ kind: 'error', title }),
  },
}));

const { ShareWithClientToggle } = await import('./share-with-client-toggle');

function file(sharedWithClient: boolean): Attachment {
  return {
    id: 88,
    fileName: 'drawings.pdf',
    sharedWithClient,
  } as Attachment;
}

afterEach(() => {
  cleanup();
  mutateCalls.length = 0;
  toasts.length = 0;
  canShare = true;
});

afterAll(() => {
  mock.module('@/hooks/use-can', () => realCan);
  mock.module('@tornotron/echno-core/attachment/hooks', () => realHooks);
});

describe('sharing a project file with the client', () => {
  test('staff share an unshared file', () => {
    const { getByRole } = render(
      <ShareWithClientToggle attachment={file(false)} />
    );

    fireEvent.click(
      getByRole('button', { name: /share drawings.pdf with the client/i })
    );

    expect(mutateCalls[0]!.variables).toEqual({
      id: 88,
      sharedWithClient: true,
    });
    act(() => mutateCalls[0]!.options.onSuccess?.());
    expect(toasts[0]).toEqual({ kind: 'success', title: 'Shared with Client' });
  });

  test('staff stop sharing a shared file', () => {
    const { getByRole } = render(
      <ShareWithClientToggle attachment={file(true)} />
    );

    const button = getByRole('button', { name: /stop sharing drawings.pdf/i });
    expect(button.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(button);

    expect(mutateCalls[0]!.variables).toEqual({
      id: 88,
      sharedWithClient: false,
    });
  });

  test('someone who may not edit documents sees the mark on a shared file only', () => {
    canShare = false;
    const shared = render(<ShareWithClientToggle attachment={file(true)} />);
    expect(shared.getByLabelText('Shared with Client')).toBeInTheDocument();
    expect(shared.queryByRole('button')).toBeNull();
    shared.unmount();

    const unshared = render(<ShareWithClientToggle attachment={file(false)} />);
    expect(unshared.container.innerHTML).toBe('');
  });
});
