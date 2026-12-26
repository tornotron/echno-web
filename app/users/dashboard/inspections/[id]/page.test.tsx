/**
 * The inspection page leads with its result (ClickUp "screen space"): the
 * headline numbers and the failed check points come before anything else,
 * and who/where/when sits in one closed strip under the header.
 *
 * Assertions are on strings, counts and document order, never on a rendered
 * Radix node: an assertion that fails while printing one hangs the reporter.
 */
import { afterAll, afterEach, describe, expect, mock, test } from 'bun:test';
import * as realUseCan from '@/hooks/use-can';
import { INSPECTION_EDIT_ACCESS, type AccessConfig } from '@/nav/access/roles';
import { createElement, type ReactNode } from 'react';
import { cleanup, render } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import * as realNavigation from 'next/navigation';
import * as realInspectionHooks from '@/hooks/inspection';
import * as realEmployeeHooks from '@tornotron/echno-core/employee/hooks';
import * as realProjectHooks from '@tornotron/echno-core/project/hooks';
import {
  CheckItemStatus,
  DefectStatus,
  InspectionOrigin,
  InspectionStatus,
  InspectionType,
  type Inspection,
  type InspectionCheckItem,
} from '@/types/inspection';

mock.module('next/navigation', () => ({
  ...realNavigation,
  useParams: () => ({ id: 'insp-1' }),
  useRouter: () => ({ push: () => {}, replace: () => {} }),
  usePathname: () => '/users/dashboard/inspections/insp-1',
  useSearchParams: () => new URLSearchParams(''),
}));

let inspection: Inspection;

mock.module('@/hooks/inspection', () => ({
  ...realInspectionHooks,
  useInspectionById: () => ({ data: inspection, isLoading: false }),
}));
mock.module('@tornotron/echno-core/employee/hooks', () => ({
  ...realEmployeeHooks,
  useEmployees: () => ({ data: [{ id: 7, name: 'Anitha Rajendran' }] }),
}));
mock.module('@tornotron/echno-core/project/hooks', () => ({
  ...realProjectHooks,
  useProjects: () => ({
    data: [{ id: 3, projectName: 'Velachery Residential Towers' }],
  }),
}));

let mayEdit = true;

const originalUseCan = { ...realUseCan };

mock.module('@/hooks/use-can', () => ({
  useCan: (config: AccessConfig) => ({
    allowed: config !== INSPECTION_EDIT_ACCESS || mayEdit,
    isLoading: false,
  }),
}));
afterAll(() => {
  mock.module('@/hooks/use-can', () => originalUseCan);
});

const { default: InspectionDetailsPage } = await import('./page');

function item(
  id: string,
  status: CheckItemStatus,
  checkPoint: string,
  category = 'Pre-pour'
): InspectionCheckItem {
  return {
    id,
    category,
    checkPoint,
    status,
    photosRequired: false,
    photos: id === 'c1' ? ['a.jpg', 'b.jpg'] : [],
    spatialPath: [],
  };
}

function makeInspection(): Inspection {
  return {
    id: 'insp-1',
    inspectionNumber: 'INSP-2027-000015',
    title: 'Tower A level 3 slab pour card',
    type: Object.values(InspectionType)[0],
    status: InspectionStatus.FAILED,
    origin: InspectionOrigin.MANUAL,
    projectId: 3,
    inspectorId: 7,
    areaInspected: 'Slab S3-A',
    drawingReference: 'STR-TA-L3-R3',
    scheduledDate: '2026-09-05',
    weatherConditions: 'Humid',
    attendees: [],
    totalCheckPoints: 3,
    passedCheckPoints: 2,
    failedCheckPoints: 1,
    defectsFound: 1,
    checkItems: [
      item('c1', CheckItemStatus.PASSED, 'Formwork level checked'),
      item('c2', CheckItemStatus.FAILED, 'Concrete temperature in range'),
      item('c3', CheckItemStatus.PASSED, 'Cover blocks placed', 'During pour'),
    ],
    defects: [
      {
        id: 'd1',
        description: 'Honeycombing in slab edge',
        severity: 'major',
        status: DefectStatus.OPEN,
        correctiveAction: 'Rectify and resurface',
        photos: ['d.jpg'],
        spatialPath: [],
      },
    ],
    spatialPath: [],
  } as unknown as Inspection;
}

function renderPage() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    createElement(
      QueryClientProvider,
      { client },
      createElement(InspectionDetailsPage) as ReactNode
    )
  );
}

afterEach(cleanup);

describe('inspection detail page', () => {
  test('offers the run sheet and Edit only with inspections:edit', () => {
    inspection = {
      ...makeInspection(),
      status: InspectionStatus.IN_PROGRESS,
    };
    const run = 'a[href$="/inspections/insp-1/run"]';

    expect(renderPage().container.querySelector(run) !== null).toBe(true);
    cleanup();

    mayEdit = false;
    const { container } = renderPage();
    expect(container.querySelector(run)).toBeNull();
    // The report is a read, so it stays.
    expect(container.textContent).toContain('Download report');
    mayEdit = true;
  });

  test('puts the result first and the reference data in a closed strip', () => {
    inspection = makeInspection();
    const { container, getByTestId } = renderPage();
    const text = container.textContent ?? '';

    const details = getByTestId('inspection-details') as HTMLDetailsElement;
    expect(details.open).toBe(false);
    // Key facts read on the closed strip.
    expect(details.textContent).toContain('Anitha Rajendran');
    expect(details.textContent).toContain('Slab S3-A');
    expect(details.textContent).toContain('STR-TA-L3-R3');
    // Weather lives in the strip, not in a card of its own.
    expect(details.textContent).toContain('Humid');
    expect(text).not.toContain('Weather Conditions');

    // Headline numbers.
    const tiles = getByTestId('stat-tiles').textContent ?? '';
    expect(tiles).toContain('67%');
    expect(tiles).toContain('Failed checks');
    expect(tiles).toContain('1 open');
    // Evidence: two check point photos and one defect photo.
    expect(tiles).toContain('Evidence3photos attached');

    // The failed check point and the defect come before the full checklist.
    const failed = text.indexOf('Failed checks (1)');
    const defects = text.indexOf('Defects (1)');
    const all = text.indexOf('All check points');
    expect(failed).toBeGreaterThan(-1);
    expect(defects).toBeGreaterThan(failed);
    expect(all).toBeGreaterThan(defects);
    expect(text.indexOf('Concrete temperature in range')).toBeLessThan(all);
  });

  test('scores each checklist category on its passed and failed points', () => {
    inspection = makeInspection();
    const { container } = renderPage();
    const text = container.textContent ?? '';
    expect(text).toContain('Compliance by category');
    expect(text).toContain('50% (1/2)');
    expect(text).toContain('100% (1/1)');
  });
});
