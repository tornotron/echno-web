import { cleanup, render } from '@testing-library/react';
import { afterEach, expect, test } from 'bun:test';
import { Line, LineChart } from 'recharts';

import { ChartCard } from './chart';

afterEach(cleanup);

function Activity({
  data,
  error,
  isLoading,
}: {
  data: { count: number }[];
  error?: string;
  isLoading?: boolean;
}) {
  return (
    <ChartCard
      title="Activity"
      config={{ count: { label: 'Updates' } }}
      error={error}
      isLoading={isLoading}
    >
      <LineChart data={data}>
        <Line dataKey="count" />
      </LineChart>
    </ChartCard>
  );
}

test('reserves the same chart height for empty, zero, and populated data', () => {
  const view = render(<Activity data={[]} />);
  const empty = view.getByRole('status');
  expect(empty.textContent).toContain('Activity will appear');
  expect(empty.className).toContain('h-[220px]');
  view.rerender(<Activity data={[{ count: 0 }, { count: Number.NaN }]} />);
  expect(view.getByRole('status').textContent).toContain(
    'Activity will appear'
  );
  view.rerender(<Activity data={[{ count: 1 }]} />);
  expect(view.queryByRole('status')).toBeNull();
  expect(view.getByRole('group', { name: 'Activity' }).className).toContain(
    'h-[220px]'
  );
});

test('shows separate loading and error messages', () => {
  const view = render(<Activity data={[]} isLoading />);
  expect(view.getByRole('status').textContent).toBe('Loading chart…');
  view.rerender(<Activity data={[]} error="Could not load activity." />);
  expect(view.getByRole('status').textContent).toBe('Could not load activity.');
});
