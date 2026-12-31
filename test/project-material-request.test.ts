import { describe, expect, test } from 'bun:test';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { routes } from '@/nav';

/**
 * The project overview's "Material Request" action outlived the material
 * request screens. Read from the source: the page is far too wired to render.
 * The action sits on the page's action ribbon.
 */
const appDir = path.join(import.meta.dir, '../app');
const source = readFileSync(
  path.join(appDir, 'users/dashboard/projects/all-projects/[id]/page.tsx'),
  'utf8'
);

describe('the project overview Material Request action', () => {
  test('opens the indent form, which exists', () => {
    expect(source).not.toInclude('material-requests');
    expect(source).toInclude('href: routes.resources.indents.new,');
    expect(
      existsSync(path.join(appDir, routes.resources.indents.new, 'page.tsx'))
    ).toBe(true);
  });

  test('is offered only to those who can raise an indent', () => {
    expect(source).toInclude(
      'const { allowed: canRequestMaterials } = useCan(INDENTS_CREATE_ACCESS);'
    );
    expect(source).toMatch(
      /href: routes\.resources\.indents\.new,\s*hidden: !canRequestMaterials,/
    );
  });
});
