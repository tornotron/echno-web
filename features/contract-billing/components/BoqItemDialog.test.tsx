/**
 * What the BOQ item dialog sends: the schedule activity picked from the
 * contract project's leaf activities, the position, and an emptied activity
 * as no link. The hooks are stubs; every module replaced here is put back when
 * the file ends, because `mock.module` is process-wide.
 *
 * Assertions are on strings, counts and booleans, never on a rendered node.
 */
import { pickSelectOption } from '@/test/pick-select-option';
import { afterAll, afterEach, describe, expect, mock, test } from 'bun:test';
import { cleanup, fireEvent, render } from '@testing-library/react';
import * as realHooks from '@tornotron/echno-core/contract-billing/hooks';
import * as realWbsHooks from '@tornotron/echno-core/wbs/hooks';
import type { BoqItem } from '@tornotron/echno-core/contract-billing/types';
import type { WbsActivity } from '@tornotron/echno-core/wbs/types';
import * as realToastStyles from '@/lib/styles/toast-styles';

// Copied now: a namespace object is live, so a mocked module reads as the mock.
const originals = {
  hooks: { ...realHooks },
  wbsHooks: { ...realWbsHooks },
  toast: { ...realToastStyles },
};

const mutation = () => ({
  mutate: mock((..._args: unknown[]) => {}),
  isPending: false,
});
const add = mutation();
const update = mutation();
let activities: WbsActivity[] = [];
let scheduleProject: number | undefined;

mock.module('@tornotron/echno-core/contract-billing/hooks', () => ({
  ...originals.hooks,
  useAddBoqItem: () => add,
  useUpdateBoqItem: () => update,
}));
mock.module('@tornotron/echno-core/wbs/hooks', () => ({
  ...originals.wbsHooks,
  useWbsSchedule: (projectId: number | undefined) => {
    scheduleProject = projectId;
    return {
      data: projectId ? { activities, dependencies: [] } : undefined,
      isPending: false,
      isError: false,
    };
  },
}));
mock.module('@/lib/styles/toast-styles', () => ({
  toast: { success: () => {}, error: () => {} },
}));

const { BoqItemDialog } = await import('./SetupDialogs');

afterAll(() => {
  mock.module(
    '@tornotron/echno-core/contract-billing/hooks',
    () => originals.hooks
  );
  mock.module('@tornotron/echno-core/wbs/hooks', () => originals.wbsHooks);
  mock.module('@/lib/styles/toast-styles', () => originals.toast);
});

afterEach(() => {
  cleanup();
  add.mutate.mockClear();
  update.mutate.mockClear();
  scheduleProject = undefined;
});

function activity(
  id: number,
  wbsCode: string,
  title: string,
  isLeaf: boolean
): WbsActivity {
  return { id, wbsCode, title, isLeaf } as WbsActivity;
}

activities = [
  activity(1, '1', 'Foundation Works', false),
  activity(2, '1.1', 'Footings', true),
  activity(3, '1.2', 'Column casting', true),
];

const ITEM: BoqItem = {
  id: 'i1',
  subContractId: 5,
  itemCode: 'CP-01',
  description: 'RCC in foundation',
  unit: 'm3',
  contractQuantity: 10,
  rate: 100,
  amount: 1000,
  wbsElementId: 2,
  wbsCode: '1.1',
  sortOrder: 4,
  certifiedQuantity: 0,
  inUse: false,
};

function field(container: HTMLElement, id: string) {
  const el = container.ownerDocument.querySelector(`#${id}`);
  if (!el) throw new Error(`no #${id}`);
  return el as HTMLInputElement | HTMLSelectElement;
}

function saveButton(container: HTMLElement) {
  const button = [...container.ownerDocument.querySelectorAll('button')].find(
    (b) => b.textContent === 'Save'
  );
  if (!button) throw new Error('no Save button');
  return button;
}

function fill(container: HTMLElement, id: string, value: string) {
  fireEvent.change(field(container, id), { target: { value } });
}

describe('BoqItemDialog', () => {
  test('lists the project leaf activities and sends the one picked', () => {
    const { container } = render(
      <BoqItemDialog
        subContractId={5}
        projectId={7}
        open
        onOpenChange={() => {}}
      />
    );
    expect(scheduleProject).toBe(7);
    const activity = field(container, 'boq-activity');
    fireEvent.click(activity);
    const options = [
      ...container.ownerDocument.querySelectorAll('[role=option]'),
    ].map((o) => o.textContent);
    fireEvent.click(activity);
    expect(options).toEqual(['None', '1.1 Footings', '1.2 Column casting']);

    fill(container, 'boq-code', 'CP-02');
    fill(container, 'boq-unit', 'm3');
    fill(container, 'boq-description', 'Column concrete');
    fill(container, 'boq-qty', '25');
    fill(container, 'boq-rate', '8500');
    pickSelectOption(field(container, 'boq-activity'), '3');
    fill(container, 'boq-position', '2');
    fireEvent.click(saveButton(container));

    expect(add.mutate).toHaveBeenCalledTimes(1);
    const sent = add.mutate.mock.calls[0]?.[0] as {
      subContractId: number;
      req: { wbsElementId?: number; sortOrder?: number; itemCode: string };
    };
    expect(sent.subContractId).toBe(5);
    expect(sent.req.itemCode).toBe('CP-02');
    expect(sent.req.wbsElementId).toBe(3);
    expect(sent.req.sortOrder).toBe(2);
  });

  test('editing to None sends no activity, which clears the link', () => {
    const { container } = render(
      <BoqItemDialog
        subContractId={5}
        projectId={7}
        item={ITEM}
        open
        onOpenChange={() => {}}
      />
    );
    expect((field(container, 'boq-activity') as HTMLSelectElement).value).toBe(
      '2'
    );
    pickSelectOption(field(container, 'boq-activity'), '');
    fireEvent.click(saveButton(container));

    expect(update.mutate).toHaveBeenCalledTimes(1);
    const sent = update.mutate.mock.calls[0]?.[0] as {
      itemId: string;
      req: { wbsElementId?: number; sortOrder?: number };
    };
    expect(sent.itemId).toBe('i1');
    expect(sent.req.wbsElementId).toBeUndefined();
    expect(sent.req.sortOrder).toBe(4);
  });

  test('refuses a position that is not a whole number', () => {
    const { container } = render(
      <BoqItemDialog
        subContractId={5}
        projectId={7}
        item={ITEM}
        open
        onOpenChange={() => {}}
      />
    );
    fill(container, 'boq-position', '1.5');
    fireEvent.click(saveButton(container));
    expect(update.mutate).not.toHaveBeenCalled();
  });

  test('a contract with no project cannot pick an activity', () => {
    const { container } = render(
      <BoqItemDialog subContractId={5} open onOpenChange={() => {}} />
    );
    expect(scheduleProject).toBeUndefined();
    expect(
      (field(container, 'boq-activity') as HTMLSelectElement).disabled
    ).toBe(true);
  });
});
