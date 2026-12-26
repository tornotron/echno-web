import { afterEach, describe, expect, test } from 'bun:test';
import { cleanup, render } from '@testing-library/react';
import { ClipboardCheck, ShieldAlert } from 'lucide-react';
import { InspectionStats } from './inspection-stats';

afterEach(cleanup);

describe('InspectionStats', () => {
  test('a failed figures read says so on each tile, never a zero', () => {
    const view = render(
      <InspectionStats
        isError
        stats={[
          {
            label: 'In View',
            count: 12,
            icon: ShieldAlert,
            separateRead: true,
          },
          { label: 'Overdue', count: 0, icon: ClipboardCheck },
        ]}
      />
    );
    const text = view.container.textContent ?? '';
    expect(text).toContain('12');
    expect(text).toContain('could not load');
    expect(text).not.toMatch(/Overdue\s*0/);
  });
});
