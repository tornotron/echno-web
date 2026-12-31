/**
 * The Needs Attention card lists a few records with links, says how many more
 * there are, and says so plainly when there is nothing.
 */
import { afterEach, describe, expect, mock, test } from 'bun:test';
import { createElement, type ReactNode } from 'react';
import { cleanup, render } from '@testing-library/react';
import { AlertCircle } from 'lucide-react';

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

const { AttentionCard } = await import('./attention-card');

afterEach(cleanup);

describe('AttentionCard', () => {
  test('links each row and counts the ones left out', () => {
    const { getByRole, getByText } = render(
      <AttentionCard
        description="Late things"
        items={[
          {
            key: 'a',
            title: 'Pour slab',
            detail: 'Due Dec 12',
            href: '/tasks/1',
            icon: AlertCircle,
          },
        ]}
        total={4}
        emptyText="Nothing late"
      />
    );
    expect(getByRole('link', { name: /Pour slab/ })).toHaveAttribute(
      'href',
      '/tasks/1'
    );
    expect(getByText('and 3 more')).toBeInTheDocument();
  });

  test('says so when there is nothing to list', () => {
    const { getByText, queryByRole } = render(
      <AttentionCard
        description="Late things"
        items={[]}
        emptyText="Nothing late"
      />
    );
    expect(getByText('Nothing late')).toBeInTheDocument();
    expect(queryByRole('link')).toBeNull();
  });
});
