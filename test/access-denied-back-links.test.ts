import { describe, expect, test } from 'bun:test';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { routes } from '@/nav';

/**
 * Every "Back" button on an Access Denied notice has to open a page. Several
 * section folders (Resources, Third Party, Workforce) hold pages but have none
 * of their own, so a route helper for one is a valid expression and a 404.
 *
 * Read from the source, because a gate only draws its button for a reader it
 * refuses and there are dozens of gated pages.
 */

const appDir = path.join(import.meta.dir, '../app');

const sources = (readdirSync(appDir, { recursive: true }) as string[])
  .filter((file) => file.endsWith('.tsx') && !file.endsWith('.test.tsx'))
  .map((file) => ({
    file,
    text: readFileSync(path.join(appDir, file), 'utf8'),
  }));

/** `backHref={x}`, `backHref="x"` and `backHref: x,` as written. */
const BACK_HREF = /backHref(?:=\{([^}]+)\}|=("[^"]+")|: ([\w.'/-]+),)/g;

/** The address a back link expression names, or undefined if unreadable. */
function resolve(expression: string): string | undefined {
  if (/^["'].*["']$/.test(expression)) return expression.slice(1, -1);
  const [root, ...keys] = expression.split('.');
  if (root !== 'routes') return undefined;
  let value: unknown = routes;
  for (const key of keys) value = (value as Record<string, unknown>)?.[key];
  return typeof value === 'string' ? value : undefined;
}

const backLinks = sources.flatMap(({ file, text }) =>
  [...text.matchAll(BACK_HREF)]
    .map((match) => match[1] ?? match[2] ?? match[3])
    // The prop's own type declaration, not a link.
    .filter((expression) => expression !== 'string')
    .map((expression) => ({ file, expression }))
);

describe('Access Denied back links', () => {
  test('are found', () => {
    expect(backLinks.length).toBeGreaterThan(50);
  });

  test('each opens a page that exists', () => {
    const broken = backLinks.filter(({ expression }) => {
      const href = resolve(expression);
      return !href || !existsSync(path.join(appDir, href, 'page.tsx'));
    });

    expect(broken).toEqual([]);
  });
});
