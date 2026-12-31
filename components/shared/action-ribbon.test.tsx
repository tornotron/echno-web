/**
 * The action ribbon is where a dashboard keeps its operations. It draws only
 * what the reader may use and disappears when that is nothing.
 */
import { afterEach, describe, expect, mock, test } from 'bun:test';
import { createElement, type ReactNode } from 'react';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { ListTodo, Upload } from 'lucide-react';

mock.module('next/link', () => ({
  default: ({
    children,
    href,
    ...rest
  }: {
    children: ReactNode;
    href: string;
  }) => createElement('a', { href, ...rest }, children),
}));

const { ActionRibbon } = await import('./action-ribbon');

afterEach(cleanup);

describe('ActionRibbon', () => {
  test('is a named toolbar of links and buttons, without the hidden ones', () => {
    const onUpload = mock(() => {});
    const { getByRole, queryByText } = render(
      <ActionRibbon
        label="Project actions"
        actions={[
          { label: 'Create Task', icon: ListTodo, href: '/tasks/new' },
          { label: 'Upload', icon: Upload, onClick: onUpload },
          { label: 'Delete', icon: Upload, href: '/x', hidden: true },
        ]}
      />
    );

    const toolbar = getByRole('toolbar', { name: 'Project actions' });
    expect(toolbar).toBeInTheDocument();
    expect(getByRole('link', { name: 'Create Task' })).toHaveAttribute(
      'href',
      '/tasks/new'
    );
    fireEvent.click(getByRole('button', { name: 'Upload' }));
    expect(onUpload).toHaveBeenCalledTimes(1);
    expect(queryByText('Delete')).toBeNull();
  });

  test('draws nothing when the reader may use none of the actions', () => {
    const { queryByRole } = render(
      <ActionRibbon
        label="Project actions"
        actions={[
          { label: 'Create Task', icon: ListTodo, href: '/t', hidden: true },
        ]}
      />
    );
    expect(queryByRole('toolbar')).toBeNull();
  });
});
