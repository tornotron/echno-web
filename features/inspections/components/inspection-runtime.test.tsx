import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';
import { createElement } from 'react';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { ApiError } from '@tornotron/echno-core';
import * as realProjectHooks from '@tornotron/echno-core/project/hooks';
import * as realEmployeeHooks from '@tornotron/echno-core/employee/hooks';
import * as realInspectionHooks from '@/hooks/inspection';
import {
  CheckItemStatus,
  InspectionResult,
  InspectionStatus,
  InspectionType,
  type Inspection,
  type InspectionCheckItem,
} from '@/types/inspection';

// ---------------------------------------------------------------------------
// Doubles
// ---------------------------------------------------------------------------

const updateInspection = {
  mutate: mock((..._args: unknown[]) => {}),
  isPending: false,
};

const photoCalls = {
  add: mock(
    async (
      ..._args: unknown[]
    ): Promise<{
      inspection?: Inspection;
      errors: { filename: string; message: string }[];
    }> => ({ errors: [] })
  ),
  remove: mock(async (..._args: unknown[]): Promise<Inspection> => {
    throw new Error('not stubbed');
  }),
};

let currentInspection: Inspection | undefined;

mock.module('@tornotron/echno-core/project/hooks', () => ({
  ...realProjectHooks,
  useProjects: () => ({ data: [{ id: 3, projectName: 'Anna Nagar Tower' }] }),
}));
mock.module('@tornotron/echno-core/employee/hooks', () => ({
  ...realEmployeeHooks,
  useEmployeeLookup: () => ({ data: [{ id: 8, name: 'Ravi Kumar' }] }),
}));
mock.module('@/hooks/inspection', () => ({
  ...realInspectionHooks,
  useInspectionById: () => ({ data: currentInspection, isLoading: false }),
  useUpdateInspection: () => updateInspection,
  useCheckItemPhotos: () => photoCalls,
  // A failed check point renders the "raise an NCR" dialog beneath it, which
  // reaches for these two. Stubbed so the run sheet is the only thing here
  // talking to anything.
  useInspections: () => ({ data: [], isLoading: false }),
  useCreateNcr: () => ({
    mutate: mock((..._args: unknown[]) => {}),
    isPending: false,
  }),
}));

const toast = {
  success: mock((..._args: unknown[]) => {}),
  error: mock((..._args: unknown[]) => {}),
  info: mock((..._args: unknown[]) => {}),
  warning: mock((..._args: unknown[]) => {}),
};
mock.module('@/lib/styles/toast-styles', () => ({ toast }));

const { InspectionRuntime } = await import('./inspection-runtime');

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const INSPECTION_ID = '22222222-2222-4222-8222-222222222222';

function checkItem(
  id: string,
  overrides: Partial<InspectionCheckItem> = {}
): InspectionCheckItem {
  return {
    id,
    category: 'Reinforcement',
    checkPoint: `Check point ${id}`,
    specification: '40mm cover',
    status: CheckItemStatus.PASSED,
    photosRequired: false,
    ...overrides,
  } as InspectionCheckItem;
}

function inspectionWith(
  checkItems: InspectionCheckItem[],
  overrides: Partial<Inspection> = {}
): Inspection {
  return {
    id: INSPECTION_ID,
    inspectionNumber: 'INS-2026-0042',
    title: 'Slab reinforcement inspection',
    type: InspectionType.QUALITY,
    status: InspectionStatus.SCHEDULED,
    result: InspectionResult.PENDING,
    projectId: 3,
    location: 'Block C, Level 4',
    areaInspected: 'Grid C3-C6',
    scheduledDate: '2026-08-25',
    inspectorId: 8,
    checkItems,
    defects: [],
    ...overrides,
  } as unknown as Inspection;
}

function renderRuntime(inspection: Inspection) {
  currentInspection = inspection;
  const view = render(
    createElement(InspectionRuntime, { inspectionId: INSPECTION_ID })
  );

  const buttonNamed = (label: string) =>
    [...view.container.querySelectorAll('button')].find((button) =>
      button.textContent?.trim().startsWith(label)
    );

  return {
    ...view,
    text: () => view.container.textContent ?? '',
    click: (label: string) => {
      const button = buttonNamed(label);
      if (!button) throw new Error(`No "${label}" button on screen`);
      fireEvent.click(button);
    },
    has: (label: string) => Boolean(buttonNamed(label)),
    button: (label: string) => {
      const button = buttonNamed(label);
      if (!button) throw new Error(`No "${label}" button on screen`);
      return button;
    },
    /** Opens the tooltip on the disabled Complete button and returns its text. */
    completeTooltip: () => {
      const trigger = view.container.querySelector(
        '[data-testid="complete-gate"]'
      );
      if (!trigger) return '';
      act(() => {
        fireEvent.focus(trigger);
      });
      return document.body.textContent ?? '';
    },
    progress: () =>
      view.container.querySelector('[data-testid="checklist-progress"]')
        ?.textContent ?? '',
    /** The request body of the most recent save. */
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    saved: () => (updateInspection.mutate.mock.calls.at(-1)![0] as any).req,
  };
}

beforeEach(() => {
  updateInspection.mutate.mockReset();
  photoCalls.add.mockReset();
  photoCalls.remove.mockReset();
  for (const spy of Object.values(toast)) spy.mockReset();
});

afterEach(() => {
  cleanup();
  currentInspection = undefined;
});

// The run sheet renders a toggle group per check point through the DOM shim,
// which is slow enough to overrun the default per-test budget.
const RENDER_TIMEOUT_MS = 20_000;

// ---------------------------------------------------------------------------
// What blocks a save
// ---------------------------------------------------------------------------

describe('InspectionRuntime — completing is gated on a usable record', () => {
  test(
    'an unanswered check point disables completion and the tooltip names it',
    () => {
      const view = renderRuntime(
        inspectionWith([
          checkItem('a'),
          checkItem('b', { status: CheckItemStatus.PENDING }),
        ])
      );

      expect(view.button('Complete inspection').disabled).toBe(true);
      expect(view.progress()).toContain('1 of 2 answered, 1 to go');

      view.click('Complete inspection');
      expect(updateInspection.mutate).not.toHaveBeenCalled();

      const tooltip = view.completeTooltip();
      expect(tooltip).toContain('1 check point is holding this up');
      expect(tooltip).toContain('Reinforcement / Check point b: no outcome');
    },
    RENDER_TIMEOUT_MS
  );

  test(
    'a failed check point with no remark disables completion',
    () => {
      // A failure with nothing written down leaves whoever picks up the NCR
      // nothing to act on, which is the whole reason the gate exists.
      const view = renderRuntime(
        inspectionWith([checkItem('a', { status: CheckItemStatus.FAILED })])
      );

      expect(view.button('Complete inspection').disabled).toBe(true);
      expect(view.completeTooltip()).toContain(
        'Reinforcement / Check point a: failed, remark missing'
      );
    },
    RENDER_TIMEOUT_MS
  );

  test(
    'writing the remark enables completion and the remark reaches the payload',
    () => {
      const view = renderRuntime(
        inspectionWith([checkItem('a', { status: CheckItemStatus.FAILED })])
      );

      fireEvent.change(view.container.querySelector('#remarks-a')!, {
        target: { value: 'Cover 20mm against a specified 40mm.' },
      });

      expect(view.button('Complete inspection').disabled).toBe(false);

      view.click('Complete inspection');

      expect(updateInspection.mutate).toHaveBeenCalledTimes(1);
      expect(view.saved().checkItems[0].remarks).toBe(
        'Cover 20mm against a specified 40mm.'
      );
    },
    RENDER_TIMEOUT_MS
  );

  test(
    'not done needs a remark, and with one it counts as answered and is submitted',
    () => {
      const view = renderRuntime(
        inspectionWith([
          checkItem('a'),
          checkItem('b', { status: CheckItemStatus.PENDING }),
        ])
      );

      // the outcome buttons repeat per row, so the last "Not done" is b's
      const notDone = [...view.container.querySelectorAll('button')].findLast(
        (button) => button.getAttribute('aria-label') === 'Not done'
      );
      if (!notDone) throw new Error('No "Not done" outcome on screen');
      fireEvent.click(notDone);

      // chosen but unexplained: still gated, and the remark field says so
      expect(view.button('Complete inspection').disabled).toBe(true);
      expect(view.completeTooltip()).toContain(
        'Reinforcement / Check point b: not done, remark missing'
      );
      expect(view.text()).toContain('Remarks (required)');

      fireEvent.change(view.container.querySelector('#remarks-b')!, {
        target: { value: 'Test pump not on site; deferred to the next visit.' },
      });

      expect(view.progress()).toContain('2 of 2 answered');
      expect(view.text()).toContain('1 not done');
      expect(view.button('Complete inspection').disabled).toBe(false);

      view.click('Complete inspection');

      const request = view.saved();
      expect(request.status).toBe(InspectionStatus.COMPLETED);
      expect(request.checkItems[1].status).toBe(CheckItemStatus.NOT_DONE);
      expect(request.checkItems[1].remarks).toBe(
        'Test pump not on site; deferred to the next visit.'
      );
      // not done is scored as neither pass nor fail: one pass of one assessed
      expect(request.result).toBe(InspectionResult.PASSED);
    },
    RENDER_TIMEOUT_MS
  );

  test(
    'a refusal from the server is rendered from its body and highlights the rows it names',
    () => {
      // The screen thought the record was complete; the server, judging the
      // checklist it was sent, did not. Its 422 names the item, by the stored id
      // the screen already holds.
      const view = renderRuntime(
        inspectionWith([checkItem('a'), checkItem('b')])
      );
      updateInspection.mutate.mockImplementation(
        (_variables: unknown, options?: unknown) => {
          const body = {
            title: 'Checklist Incomplete',
            status: 422,
            detail:
              'Inspection INS-2026-0042 cannot be submitted: 1 check point is still unanswered.',
            message:
              'Inspection INS-2026-0042 cannot be submitted: 1 check point is still unanswered.',
            unansweredItems: [
              {
                index: 1,
                id: 'b',
                category: 'Reinforcement',
                checkPoint: 'Check point b',
              },
            ],
          };
          (options as { onError: (error: unknown) => void }).onError(
            new ApiError(
              body.message,
              422,
              undefined,
              undefined,
              body.title,
              body
            )
          );
        }
      );

      view.click('Complete inspection');

      expect(view.text()).toContain(
        'The server would not complete this inspection'
      );
      expect(view.text()).toContain('1 check point is still unanswered');
      expect(view.text()).toContain('Reinforcement / Check point b');
      expect(view.text()).toContain(
        'The server has no outcome for this check point.'
      );
      expect(toast.error).toHaveBeenCalledTimes(1);
    },
    RENDER_TIMEOUT_MS
  );
});

// ---------------------------------------------------------------------------
// What gets sent
// ---------------------------------------------------------------------------

describe('InspectionRuntime — the save payload', () => {
  test(
    'completing sends every check point back, scored, with no view state on it',
    () => {
      const view = renderRuntime(
        inspectionWith([
          checkItem('a'),
          checkItem('b', {
            status: CheckItemStatus.FAILED,
            remarks: 'Spacing 200mm against a specified 150mm.',
          }),
          checkItem('c', { status: CheckItemStatus.NOT_APPLICABLE }),
        ])
      );

      view.click('Complete inspection');

      const request = view.saved();
      expect(request.status).toBe(InspectionStatus.COMPLETED);
      // One pass and one fail assessed, the N/A ignored: 50%, which is a fail.
      expect(request.result).toBe(InspectionResult.FAILED);
      expect(request.checkItems.length).toBe(3);
      expect(
        request.checkItems.map((item: { status: string }) => item.status)
      ).toEqual([
        CheckItemStatus.PASSED,
        CheckItemStatus.FAILED,
        CheckItemStatus.NOT_APPLICABLE,
      ]);
      // `key` is the runtime's own React key. The endpoint replaces the whole
      // set, so anything extra on the way out is a field the backend rejects.
      expect(Object.hasOwn(request.checkItems[0], 'key')).toBe(false);
    },
    RENDER_TIMEOUT_MS
  );

  test(
    'an outcome recorded on screen is the one that is saved',
    () => {
      const view = renderRuntime(
        inspectionWith([checkItem('a', { status: CheckItemStatus.PENDING })])
      );

      const passed = [...view.container.querySelectorAll('button')].find(
        (button) => button.getAttribute('aria-label') === 'Passed'
      );
      if (!passed) throw new Error('No "Passed" outcome on screen');
      fireEvent.click(passed);

      view.click('Complete inspection');

      expect(updateInspection.mutate).toHaveBeenCalledTimes(1);
      expect(view.saved().checkItems[0].status).toBe(CheckItemStatus.PASSED);
    },
    RENDER_TIMEOUT_MS
  );

  test(
    'an all-pass inspection is recorded as passed',
    () => {
      const view = renderRuntime(
        inspectionWith([checkItem('a'), checkItem('b')])
      );

      view.click('Complete inspection');

      expect(view.saved().result).toBe(InspectionResult.PASSED);
    },
    RENDER_TIMEOUT_MS
  );

  test(
    'a critical defect fails the inspection whatever the score says',
    () => {
      const view = renderRuntime(
        inspectionWith([checkItem('a')], {
          // Severity is free text on the backend, so the match is case-blind.
          defects: [
            {
              id: 'd1',
              category: 'Structural',
              description: 'Honeycombing at the column head',
              severity: 'Critical',
              status: 'open',
            },
          ],
        } as unknown as Partial<Inspection>)
      );

      view.click('Complete inspection');

      expect(view.saved().result).toBe(InspectionResult.FAILED);
      // PUT replaces the whole inspection, so a defect recorded elsewhere has to
      // be threaded back or it is deleted by this save.
      expect(view.saved().defects.length).toBe(1);
      expect(view.saved().defects[0].description).toBe(
        'Honeycombing at the column head'
      );
    },
    RENDER_TIMEOUT_MS
  );

  test(
    'saving progress moves a scheduled inspection into progress and concludes nothing',
    () => {
      const view = renderRuntime(
        inspectionWith([
          checkItem('a'),
          checkItem('b', { status: CheckItemStatus.PENDING }),
        ])
      );

      view.click('Save progress');

      const request = view.saved();
      expect(request.status).toBe(InspectionStatus.IN_PROGRESS);
      // A part-way save is not a verdict, so the stored result is carried over.
      expect(request.result).toBe(InspectionResult.PENDING);
    },
    RENDER_TIMEOUT_MS
  );

  test(
    'saving progress again does not drag an in-progress inspection backwards',
    () => {
      const view = renderRuntime(
        inspectionWith([checkItem('a')], {
          status: InspectionStatus.IN_PROGRESS,
        })
      );

      view.click('Save progress');

      expect(view.saved().status).toBe(InspectionStatus.IN_PROGRESS);
    },
    RENDER_TIMEOUT_MS
  );
});

// ---------------------------------------------------------------------------
// Required photos
// ---------------------------------------------------------------------------

describe('InspectionRuntime, a check point that requires a photo', () => {
  test(
    'passed with no photo disables completion and the tooltip says so',
    () => {
      const view = renderRuntime(
        inspectionWith([
          checkItem('a', { photosRequired: true, photos: [], photoUrls: [] }),
        ])
      );

      expect(view.button('Complete inspection').disabled).toBe(true);
      expect(view.completeTooltip()).toContain(
        'Reinforcement / Check point a: photo required'
      );
      expect(view.text()).toContain('Photo required');
      expect(view.text()).toContain(
        'A photo is required before this inspection can be completed.'
      );
    },
    RENDER_TIMEOUT_MS
  );

  test(
    'not done or not applicable needs no photo',
    () => {
      const view = renderRuntime(
        inspectionWith([
          checkItem('a', {
            photosRequired: true,
            status: CheckItemStatus.NOT_APPLICABLE,
          }),
          checkItem('b', {
            photosRequired: true,
            status: CheckItemStatus.NOT_DONE,
            remarks: 'Area still shuttered.',
          }),
        ])
      );

      expect(view.button('Complete inspection').disabled).toBe(false);
    },
    RENDER_TIMEOUT_MS
  );

  test(
    'adding a photo keeps the answers not yet saved and enables completion',
    async () => {
      const before = inspectionWith(
        [
          checkItem('a', { photosRequired: true, photos: [], photoUrls: [] }),
          checkItem('b', { status: CheckItemStatus.PENDING }),
        ],
        { version: 4 }
      );
      const view = renderRuntime(before);

      // b is answered on screen but not saved
      const passed = [...view.container.querySelectorAll('button')].findLast(
        (button) => button.getAttribute('aria-label') === 'Passed'
      );
      if (!passed) throw new Error('No "Passed" outcome on screen');
      fireEvent.click(passed);

      photoCalls.add.mockImplementation(async () => ({
        errors: [],
        inspection: inspectionWith(
          [
            checkItem('a', {
              photosRequired: true,
              photos: ['inspection-photos/1/x/a.jpg'],
              photoUrls: ['https://store.example/a.jpg'],
            }),
            checkItem('b', { status: CheckItemStatus.PENDING }),
          ],
          { version: 5 }
        ),
      }));

      const input = view.container.querySelector<HTMLInputElement>('#photos-a');
      if (!input) throw new Error('No photo picker on check point a');
      const file = new File(['x'], 'a.jpg', { type: 'image/jpeg' });
      await act(async () => {
        fireEvent.change(input, { target: { files: [file] } });
      });

      expect(photoCalls.add).toHaveBeenCalledTimes(1);
      expect(photoCalls.add.mock.calls[0]?.[0]).toBe(INSPECTION_ID);
      expect(photoCalls.add.mock.calls[0]?.[1]).toBe('a');
      expect(photoCalls.add.mock.calls[0]?.[3]).toBe(4);
      expect(
        view.container.querySelector('img[src="https://store.example/a.jpg"]')
      ).not.toBeNull();
      expect(view.button('Complete inspection').disabled).toBe(false);

      view.click('Complete inspection');

      const request = view.saved();
      // the photo goes back as its storage key, b keeps its unsaved answer, and
      // the save carries the version the photo call returned
      expect(request.checkItems[0].photos).toEqual([
        'inspection-photos/1/x/a.jpg',
      ]);
      expect(request.checkItems[1].status).toBe(CheckItemStatus.PASSED);
      expect(request.version).toBe(5);
      for (const field of ['photoUrls', 'itemId', 'key']) {
        expect(Object.hasOwn(request.checkItems[0], field)).toBe(false);
      }
    },
    RENDER_TIMEOUT_MS
  );

  test(
    'a missing-photo refusal from the server names the check point',
    () => {
      const view = renderRuntime(
        inspectionWith([
          checkItem('a', {
            photosRequired: true,
            photos: ['stale-reference'],
          }),
        ])
      );
      updateInspection.mutate.mockImplementation(
        (_variables: unknown, options?: unknown) => {
          const body = {
            title: 'Photos Missing',
            status: 422,
            message:
              'Inspection INS-2026-0042 cannot be submitted: 1 check point needs a photo.',
            missingPhotoItems: [
              {
                index: 0,
                id: 'a',
                category: 'Reinforcement',
                checkPoint: 'Check point a',
              },
            ],
          };
          (options as { onError: (error: unknown) => void }).onError(
            new ApiError(
              body.message,
              422,
              undefined,
              undefined,
              body.title,
              body
            )
          );
        }
      );

      view.click('Complete inspection');

      expect(view.text()).toContain('1 check point needs a photo');
      expect(view.text()).toContain(
        'The server has no photo for this check point.'
      );
    },
    RENDER_TIMEOUT_MS
  );
});

// ---------------------------------------------------------------------------
// Closed inspections
// ---------------------------------------------------------------------------

describe('InspectionRuntime — a concluded inspection is a record, not a form', () => {
  test(
    'a completed inspection offers no way to write to it',
    () => {
      const view = renderRuntime(
        inspectionWith([checkItem('a')], {
          status: InspectionStatus.COMPLETED,
        })
      );

      expect(view.has('Complete inspection')).toBe(false);
      expect(view.has('Save progress')).toBe(false);
      expect(view.text()).toContain('This inspection is closed');
      expect(
        view.container.querySelector<HTMLTextAreaElement>('#remarks-a')!
          .disabled
      ).toBe(true);
    },
    RENDER_TIMEOUT_MS
  );

  test(
    'an inspection with no scheduled date cannot be saved at all',
    () => {
      const view = renderRuntime(
        inspectionWith([checkItem('a')], { scheduledDate: undefined })
      );

      view.click('Complete inspection');

      expect(updateInspection.mutate).not.toHaveBeenCalled();
      expect(view.text()).toContain('This inspection has no scheduled date');
    },
    RENDER_TIMEOUT_MS
  );
});
