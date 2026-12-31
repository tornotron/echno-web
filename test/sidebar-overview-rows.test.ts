import { describe, expect, test } from 'bun:test';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { getSidebarItems, resolveSidebarAccess } from '@/nav';

const items = getSidebarItems();
const overviewOf = (id: string) =>
  items.find((item) => item.id === id)?.children.find((c) => c.isOverview);

describe('sidebar overview rows', () => {
  test('groups with a page of their own open it from the first row', () => {
    for (const id of ['projects', 'inspections', 'attendance', 'finance']) {
      const group = items.find((item) => item.id === id)!;
      expect(group.children[0]).toMatchObject({
        label: 'Overview',
        path: group.path,
      });
    }
  });

  test('groups without a page get none', () => {
    for (const id of ['resources', 'third-party', 'workforce']) {
      expect(overviewOf(id)).toBeUndefined();
    }
  });

  test('every row the sidebar can link to has a page', () => {
    const linked = items.flatMap((item) =>
      item.children.length > 0 ? item.children : [item]
    );
    const missing = linked.filter(
      (row) =>
        !existsSync(path.join(import.meta.dir, '../app', row.path, 'page.tsx'))
    );
    expect(missing.map((row) => row.path)).toEqual([]);
  });

  test('Projects lists its three organisation-wide lists under the overview', () => {
    const projects = items.find((item) => item.id === 'projects')!;
    expect(
      projects.children.map((c) => ({ label: c.label, path: c.path }))
    ).toEqual([
      { label: 'Overview', path: '/users/dashboard/projects' },
      { label: 'All Projects', path: '/users/dashboard/projects/all-projects' },
      { label: 'All Tasks', path: '/users/dashboard/projects/all-tasks' },
      { label: 'All Issues', path: '/users/dashboard/projects/all-issues' },
    ]);
  });

  test('the Inspections overview is withheld without inspections:read', () => {
    const inspections = resolveSidebarAccess(items, {
      isAuthenticated: true,
      enabledModules: new Set(['inspections', 'work-progress']) as never,
    }).find((item) => item.id === 'inspections')!;

    expect(inspections.locked).toBe(false);
    expect(inspections.children.some((c) => c.isOverview)).toBe(false);
  });
});
