import { describe, expect, test } from 'bun:test';
import type { Employee } from '@tornotron/echno-core/employee/types';
import type { Project } from '@tornotron/echno-core/project/types';
import type { Vendor } from '@tornotron/echno-core/vendor/types';
import {
  applyBreadcrumbOverrides,
  applyInspectionCategoryCrumb,
  inspectionListPath,
  parseInspectionRecordIds,
  getNameForId,
  recordFallbackResolver,
  truncateText,
  type BreadcrumbItemData,
} from './breadcrumb-utils';

const employee = { id: 3, name: 'Anjali' } as unknown as Employee;
const project = { id: 2, projectName: 'Tower A' } as unknown as Project;

describe('truncateText', () => {
  test('returns the text unchanged when within the limit', () => {
    expect(truncateText('short', 30)).toBe('short');
    expect(truncateText('exactly-ten', 11)).toBe('exactly-ten');
  });

  test('slices and appends an ellipsis when over the limit', () => {
    expect(truncateText('abcdef', 3)).toBe('abc...');
  });

  test('defaults to a 30-char limit', () => {
    const long = 'x'.repeat(40);
    expect(truncateText(long)).toBe('x'.repeat(30) + '...');
  });
});

describe('getNameForId', () => {
  test('chat rooms use the room name or a Room fallback', () => {
    expect(
      getNameForId(
        '5',
        ['chat'],
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        'General'
      )
    ).toBe('General');
    expect(getNameForId('5', ['chat'])).toBe('Room 5');
  });

  test('a vendor resolves by its object or a Vendor fallback', () => {
    const vendor = { name: 'BuildMart' } as unknown as Vendor;
    expect(
      getNameForId(
        '9',
        ['vendors'],
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        vendor
      )
    ).toBe('BuildMart');
    expect(getNameForId('9', ['vendors'])).toBe('Vendor 9');
  });

  test('the resolved project names its own segment, else a Project fallback', () => {
    expect(
      getNameForId('2', ['projects'], undefined, undefined, undefined, project)
    ).toBe('Tower A');
    // A stale project from a previous route must not name a segment it is not.
    expect(
      getNameForId('99', ['projects'], undefined, undefined, undefined, project)
    ).toBe('Project 99');
    expect(
      getNameForId(
        '2',
        ['projects'],
        undefined,
        undefined,
        undefined,
        undefined
      )
    ).toBe('Project 2');
  });

  test('the resolved employee names its own segment, else the literal Employee', () => {
    expect(getNameForId('3', ['employees'], employee)).toBe('Anjali');
    expect(getNameForId('99', ['employees'], employee)).toBe('Employee');
    expect(getNameForId('3', ['employees'], undefined)).toBe('Employee');
  });

  test('delegates to the fallback resolver for unmapped segments', () => {
    const resolver = (segment: string, numericId: number) =>
      segment === 'gadgets' ? `Gadget ${numericId}` : undefined;
    expect(
      getNameForId(
        '7',
        ['gadgets'],
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        resolver
      )
    ).toBe('Gadget 7');
  });

  test('an asset crumb shows that asset, never another record', () => {
    const flowAsset = { id: 9, name: 'Flow Asset' };
    expect(assetCrumb('9', flowAsset)).toBe('Flow Asset');
    expect(assetCrumb('9')).toBe('Asset');
    expect(assetCrumb('1', flowAsset)).toBe('Asset');
  });

  test('records with no lookup read as what they are', () => {
    const resolver = recordFallbackResolver();
    expect(resolver('stock-adjustments', 1)).toBe('Stock Adjustment');
    expect(resolver('goods-receipts', 1)).toBe('Goods Receipt');
    expect(resolver('receipts', 1)).toBe('Receipt');
    expect(resolver('expenses', 1)).toBe('Expense');
    expect(resolver('gadgets', 1)).toBeUndefined();
  });

  test('returns the raw id when nothing matches', () => {
    expect(getNameForId('7', ['unknown-segment'])).toBe('7');
  });
});

function assetCrumb(id: string, asset?: { id: number; name: string }) {
  return getNameForId(
    id,
    ['assets'],
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    recordFallbackResolver(asset)
  );
}

function crumb(over: Partial<BreadcrumbItemData>): BreadcrumbItemData {
  return {
    href: '/x',
    label: 'X',
    fullName: 'X',
    isLast: false,
    isNonInteractive: false,
    isTruncated: false,
    ...over,
  };
}

describe('applyBreadcrumbOverrides', () => {
  test('relabels the Apply crumb in leave edit mode', () => {
    const items = [
      crumb({ label: 'Apply for Leave', fullName: 'Apply for Leave' }),
    ];
    applyBreadcrumbOverrides(
      items,
      '/users/dashboard/attendance/my-leaves/apply',
      new URLSearchParams('edit=42')
    );
    expect(items[0].label).toBe('Edit Leave Request');
    expect(items[0].fullName).toBe('Edit Leave Request');
  });

  test('leaves items untouched without the edit param', () => {
    const items = [
      crumb({ label: 'Apply for Leave', fullName: 'Apply for Leave' }),
    ];
    applyBreadcrumbOverrides(
      items,
      '/users/dashboard/attendance/my-leaves/apply',
      new URLSearchParams('')
    );
    expect(items[0].label).toBe('Apply for Leave');
  });

  test('a new issue from a task replaces Issues with Tasks then the task title', () => {
    const items = [
      crumb({ label: 'Project', href: '/dashboard/projects/1' }),
      crumb({ label: 'Issues', href: '/dashboard/projects/1/issues' }),
      crumb({
        label: 'New',
        href: '/dashboard/projects/1/issues/new',
        isLast: true,
      }),
    ];
    applyBreadcrumbOverrides(
      items,
      '/dashboard/projects/1/issues/new',
      new URLSearchParams('taskId=8'),
      { title: 'Fix the wall' } as never
    );
    const labels = items.map((i) => i.label);
    expect(labels).toEqual(['Project', 'Tasks', 'Fix the wall', 'New']);
    // hrefs derived from the project href
    const tasksCrumb = items.find((i) => i.label === 'Tasks')!;
    expect(tasksCrumb.href).toBe('/dashboard/projects/1/tasks');
    const taskCrumb = items.find((i) => i.label === 'Fix the wall')!;
    expect(taskCrumb.href).toBe('/dashboard/projects/1/tasks/8');
    // isLast recalculated onto the final crumb only
    expect(items.at(-1)!.isLast).toBe(true);
    expect(tasksCrumb.isLast).toBe(false);
  });
});

function inspectionCrumb(href: string, label: string): BreadcrumbItemData {
  return {
    href,
    label,
    fullName: label,
    isLast: false,
    isNonInteractive: false,
    isTruncated: false,
  };
}

describe('inspection-module records', () => {
  const uuid = '3f2c1a9e-8b7d-4c6e-9f10-112233445566';

  test('an open inspection is read off the path, a sub-page is not', () => {
    expect(
      parseInspectionRecordIds(`/users/dashboard/inspections/${uuid}/run`)
        .inspectionId
    ).toBe(uuid);
    expect(
      parseInspectionRecordIds('/users/dashboard/inspections/qa-qc')
        .inspectionId
    ).toBeUndefined();
    expect(
      parseInspectionRecordIds(`/users/dashboard/inspections/ncr/${uuid}`)
    ).toMatchObject({ inspectionId: undefined, ncrId: uuid });
  });

  test('bills and contracts are read off the billing paths', () => {
    expect(
      parseInspectionRecordIds('/users/dashboard/inspections/billing/bills/7')
        .billId
    ).toBe('7');
    expect(
      parseInspectionRecordIds(
        '/users/dashboard/inspections/billing/contracts/12'
      ).contractId
    ).toBe('12');
  });

  test('a QA/QC inspection gets its list step back', () => {
    const items = [
      inspectionCrumb('/users/dashboard/inspections', 'Inspections'),
      inspectionCrumb(
        `/users/dashboard/inspections/${uuid}`,
        'Slab pour check'
      ),
      inspectionCrumb(`/users/dashboard/inspections/${uuid}/run`, 'Run'),
    ];
    applyInspectionCategoryCrumb(
      items,
      `/users/dashboard/inspections/${uuid}/run`,
      'qa-qc'
    );
    expect(items.map((i) => i.label)).toEqual([
      'Inspections',
      'QA/QC',
      'Slab pour check',
      'Run',
    ]);
    expect(items[1].href).toBe('/users/dashboard/inspections/qa-qc');
    expect(items.at(-1)?.isLast).toBe(true);
  });

  test('a category with no list adds no step', () => {
    const items = [
      inspectionCrumb('/users/dashboard/inspections', 'Inspections'),
      inspectionCrumb(`/users/dashboard/inspections/${uuid}`, 'Check'),
    ];
    applyInspectionCategoryCrumb(
      items,
      `/users/dashboard/inspections/${uuid}`,
      'compliance'
    );
    expect(items).toHaveLength(2);
    expect(inspectionListPath('compliance')).toBeUndefined();
    expect(inspectionListPath('safety')).toBe(
      '/users/dashboard/inspections/safety'
    );
  });
});
