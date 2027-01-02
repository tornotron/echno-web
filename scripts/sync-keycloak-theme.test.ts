import { describe, expect, test } from 'bun:test';
import {
  extractTokens,
  staleOutputs,
  stampVersions,
} from './sync-keycloak-theme';

describe('the Keycloak theme', () => {
  // Fails when a token, a logo or a theme file changed without a sync.
  test('matches the app (fix with "bun run keycloak:sync")', () => {
    expect(staleOutputs()).toEqual([]);
  });
});

describe('extractTokens', () => {
  const globals = `
:root { --a: var(--b); --b: 1px; --unused: 2px; }
:root.dark,
.on-deep { --b: 3px; }
.on-deep { --a: 4px; }
`;

  test('keeps what is read, directly or through another token', () => {
    const css = extractTokens(globals, 'p { margin: var(--a); }');
    expect(css).toContain(':root {\n  --a: var(--b);\n  --b: 1px;\n}');
    expect(css).not.toContain('--unused');
  });

  test('drops app-only selectors', () => {
    const css = extractTokens(globals, 'p { margin: var(--a); }');
    expect(css).toContain(':root.dark {\n  --b: 3px;\n}');
    expect(css).not.toContain('on-deep');
  });
});

const stamp = (content: string) =>
  stampVersions('parent=x\nstyles=a.css?v=old b.css', () => content);

describe('stampVersions', () => {
  test('replaces an old stamp and leaves other lines alone', () => {
    expect(stamp('one')).toMatch(
      /^parent=x\nstyles=a\.css\?v=[\da-f]{8} b\.css\?v=[\da-f]{8}$/
    );
    expect(stamp('one')).not.toBe(stamp('two'));
  });
});
