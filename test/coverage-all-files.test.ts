/**
 * Loads every source module, so a coverage run counts the files no other test
 * imports as unexecuted instead of leaving them out of the total.
 */
import { expect, mock, test } from 'bun:test';
import path from 'node:path';

const root = path.join(import.meta.dir, '..');

// Next's guard against server modules in client bundles; meaningless here.
mock.module('server-only', () => ({}));
// `next/font` is compiled away by Next, so the package exports nothing here.
mock.module('next/font/google', () => ({
  Archivo: () => ({ className: '' }),
}));

test('every source module loads, so coverage counts all of them', async () => {
  const glob = new Bun.Glob(
    '{app,components,config,features,hooks,lib,nav,services,types}/**/*.{ts,tsx}'
  );
  // Sign-in modules read their environment when first loaded, so loading them
  // here would leave their own tests with an empty one.
  const skipped = [
    'lib/auth/',
    'app/api/auth/',
    'app/api/v1/',
    'app/api/session/',
    'config/env',
  ];
  const files = [...glob.scanSync(root)].filter(
    (file) =>
      !/\.(test|d)\.tsx?$/.test(file) &&
      !skipped.some((prefix) => file.startsWith(prefix))
  );
  expect(files.length).toBeGreaterThan(900);
  for (const file of files.toSorted()) await import(path.join(root, file));
}, 60_000);
