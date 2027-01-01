import {
  act,
  cleanup,
  fireEvent,
  render,
  renderHook,
} from '@testing-library/react';
import { afterEach, expect, test } from 'bun:test';

import { Checkbox } from '@/components/shadcn/checkbox';

import { useRowSelection } from './use-row-selection';

test('extends or clears a continuous selection while skipping disabled rows', () => {
  const { result, rerender } = renderHook(
    ({ view }) => useRowSelection([1, null, 3, 4, 5], view),
    { initialProps: { view: 'first' } }
  );
  act(() => result.current.toggle(1));
  expect(result.current.headerProps.checked).toBe('indeterminate');
  expect(result.current.rowProps(null).disabled).toBe(true);
  act(() => result.current.toggle(4, true));
  expect(result.current.selected).toEqual([1, 3, 4]);
  act(() => result.current.toggle(1, true));
  expect(result.current.selected).toEqual([]);
  act(() => result.current.toggle(1));
  rerender({ view: 'sorted' });
  act(() => result.current.toggle(5, true));
  expect(result.current.selected).toEqual([1, 5]);
  act(() => result.current.headerProps.onCheckedChange(true));
  expect(result.current.headerProps.checked).toBe(true);
  act(() => result.current.clear());
  expect(result.current.headerProps.checked).toBe(false);
});

afterEach(cleanup);

function Rows() {
  const selection = useRowSelection([1, 2, null, 4, 5]);
  return (
    <>
      <Checkbox aria-label="Select all" {...selection.headerProps} />
      {[1, 2, null, 4, 5].map((id) => (
        <Checkbox
          aria-label={String(id)}
          key={id ?? 'disabled'}
          {...selection.rowProps(id)}
        />
      ))}
    </>
  );
}

test('Option-click and Shift-arrow extend the selection in display order', () => {
  const view = render(<Rows />);
  const row = (name: string) => view.getByRole('checkbox', { name });
  fireEvent.click(row('1'));
  fireEvent.click(row('4'), { altKey: true });
  expect(row('2').getAttribute('aria-checked')).toBe('true');
  expect(row('Select all').getAttribute('aria-checked')).toBe('mixed');
  expect((row('null') as HTMLButtonElement).disabled).toBe(true);
  fireEvent.keyDown(row('4'), { key: 'ArrowDown', shiftKey: true });
  expect(document.activeElement).toBe(row('5'));
  expect(row('Select all').getAttribute('aria-checked')).toBe('true');
  fireEvent.keyDown(row('2'), { key: ' ', shiftKey: true });
  expect(row('2').getAttribute('aria-checked')).toBe('false');
  expect(row('4').getAttribute('aria-checked')).toBe('false');
});
