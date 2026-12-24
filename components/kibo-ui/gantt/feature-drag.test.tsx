/**
 * Dragging a bar on the Schedule tab saved nothing: the bar read the pointer
 * from a mouse hook whose ref it never attached, so the position stayed at 0.
 * Moving the bar shifted nothing, and a handle jumped to the first visible
 * month and stuck there. The bar now reads the pointer from the drag itself.
 */
import { afterEach, describe, expect, mock, test } from 'bun:test';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { addDays, differenceInCalendarDays } from 'date-fns';
import { GanttFeatureItem, GanttProvider } from './index';

afterEach(cleanup);

const today = new Date();
const startAt = addDays(
  new Date(today.getFullYear(), today.getMonth(), today.getDate()),
  10
);
const endAt = addDays(startAt, 10);

function renderBar(onMove: (id: string, s: Date, e: Date | null) => void) {
  return render(
    <GanttProvider range="monthly" zoom={100}>
      <GanttFeatureItem
        endAt={endAt}
        id="task-1"
        name="Pour slab"
        onMove={onMove}
        startAt={startAt}
        status={{ id: 's', name: 'Upcoming', color: '#999' }}
      />
    </GanttProvider>
  );
}

/** Presses on the element, moves the pointer by `dx` pixels in two steps, and lets go. */
function drag(element: Element, fromX: number, dx: number) {
  act(() => {
    fireEvent.mouseDown(element, { button: 0, clientX: fromX, clientY: 5 });
  });
  act(() => {
    fireEvent.mouseMove(document, { clientX: fromX + dx / 2, clientY: 5 });
  });
  act(() => {
    fireEvent.mouseMove(document, { clientX: fromX + dx, clientY: 5 });
  });
  act(() => {
    fireEvent.mouseUp(document, { button: 0, clientX: fromX + dx, clientY: 5 });
  });
}

describe('dragging a Gantt bar', () => {
  test('moving the bar shifts both dates and keeps its length', () => {
    const onMove = mock(() => {});
    const { getByText } = renderBar(onMove);

    drag(getByText('Pour slab'), 200, 100);

    expect(onMove).toHaveBeenCalled();
    const [id, movedStart, movedEnd] = onMove.mock.calls.at(-1) as unknown as [
      string,
      Date,
      Date,
    ];
    expect(id).toBe('task-1');
    expect(differenceInCalendarDays(movedStart, startAt)).toBeGreaterThan(0);
    expect(differenceInCalendarDays(movedEnd, movedStart)).toBe(
      differenceInCalendarDays(endAt, startAt)
    );
  });

  test('the start handle follows the pointer and stops at the end date', () => {
    const onMove = mock(() => {});
    const { container } = renderBar(onMove);
    const handles = container.querySelectorAll('[class*="cursor-col-resize"]');
    expect(handles.length).toBe(2);

    // Far to the right of the bar: past its end, so the start stops there.
    drag(handles[0], 0, 6000);

    const [, movedStart, movedEnd] = onMove.mock.calls.at(-1) as unknown as [
      string,
      Date,
      Date,
    ];
    expect(movedStart.getTime()).toBe(endAt.getTime());
    expect(movedEnd.getTime()).toBe(endAt.getTime());
  });
});
