/**
 * Dragging a bar on the Schedule tab saved nothing: the bar read the pointer
 * from a mouse hook whose ref it never attached, so the position stayed at 0.
 * Moving the bar shifted nothing, and a handle jumped to the first months of
 * the timeline and stuck there. The bar now follows the raw pointer.
 *
 * In this DOM the timeline starts on 1 January of last year at x = 0, and a
 * monthly column is 150 px wide, so February runs 5 px a day from x = 150:
 * x = 160 is 3 February and x = 210 is 13 February.
 */
import { afterEach, describe, expect, mock, test } from 'bun:test';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { addDays, differenceInCalendarDays } from 'date-fns';
import { GanttFeatureItem, GanttProvider } from './index';

/**
 * When a drag ends, dnd-kit keeps a capturing click listener on the document
 * that stops every click, and removes it on a 50 ms timer that unmounting does
 * not clear. Bun runs all test files in one DOM, so a click fired by the next
 * test or file inside that window never reaches React: a Radix Select did not
 * open in the sub-category tests, which ran right after this file on CI.
 * Waiting out the same delay, on a timer set after dnd-kit's, removes the
 * listener before the next test starts.
 */
const DND_KIT_LISTENER_REMOVAL_MS = 50;

afterEach(async () => {
  cleanup();
  await new Promise((resolve) =>
    setTimeout(resolve, DND_KIT_LISTENER_REMOVAL_MS)
  );
});

const today = new Date();
const startAt = addDays(
  new Date(today.getFullYear(), today.getMonth(), today.getDate()),
  10
);
const endAt = addDays(startAt, 10);
const thirteenthFebLastYear = new Date(today.getFullYear() - 1, 1, 13);

type Move = (id: string, s: Date, e: Date | null) => void;

function renderBar(onMove: Move) {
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

function press(element: Element, x: number) {
  act(() => {
    fireEvent.mouseDown(element, { button: 0, clientX: x, clientY: 5 });
  });
}

function moveTo(x: number) {
  act(() => {
    fireEvent.mouseMove(document, { clientX: x, clientY: 5 });
  });
}

/** Presses on the element at `fromX`, moves the pointer to `toX` in two steps, and lets go. */
function drag(element: Element, fromX: number, toX: number) {
  press(element, fromX);
  moveTo((fromX + toX) / 2);
  moveTo(toX);
  act(() => {
    fireEvent.mouseUp(document, { button: 0, clientX: toX, clientY: 5 });
  });
}

function lastMove(onMove: ReturnType<typeof mock>) {
  return onMove.mock.calls.at(-1) as unknown as [string, Date, Date];
}

function handles(container: HTMLElement) {
  return container.querySelectorAll('[class*="cursor-col-resize"]');
}

describe('dragging a Gantt bar', () => {
  test('moving the bar shifts both dates by the days the pointer moved', () => {
    const onMove = mock(() => {});
    const { getByText } = renderBar(onMove);

    drag(getByText('Pour slab'), 160, 210);

    const [id, movedStart, movedEnd] = lastMove(onMove);
    expect(id).toBe('task-1');
    expect(differenceInCalendarDays(movedStart, startAt)).toBe(10);
    expect(differenceInCalendarDays(movedEnd, endAt)).toBe(10);
  });

  test('the start handle follows the pointer', () => {
    const onMove = mock(() => {});
    const { container } = renderBar(onMove);
    expect(handles(container).length).toBe(2);

    drag(handles(container)[0]!, 160, 210);

    const [, movedStart, movedEnd] = lastMove(onMove);
    expect(movedStart.getTime()).toBe(thirteenthFebLastYear.getTime());
    expect(movedEnd.getTime()).toBe(endAt.getTime());
  });

  test('the start handle stops at the end date', () => {
    const onMove = mock(() => {});
    const { container } = renderBar(onMove);

    // Far to the right of the bar: past its end, so the start stops there.
    drag(handles(container)[0]!, 0, 6000);

    const [, movedStart, movedEnd] = lastMove(onMove);
    expect(movedStart.getTime()).toBe(endAt.getTime());
    expect(movedEnd.getTime()).toBe(endAt.getTime());
  });

  test('a cancelled drag puts the dates back, so the next drop does not save it', () => {
    const onMove = mock(() => {});
    const { getByText } = renderBar(onMove);
    const bar = getByText('Pour slab');

    press(bar, 160);
    moveTo(185);
    moveTo(210);
    act(() => {
      fireEvent.keyDown(document, { key: 'Escape', code: 'Escape' });
    });
    expect(onMove).not.toHaveBeenCalled();

    drag(bar, 160, 185);

    const [, movedStart] = lastMove(onMove);
    expect(differenceInCalendarDays(movedStart, startAt)).toBe(5);
  });
});
