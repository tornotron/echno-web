import { afterEach, describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { PALETTES } from '@/lib/appearance';
import { signInAppearance } from './sign-in-appearance';

describe('signInAppearance', () => {
  afterEach(() => {
    delete document.documentElement.dataset.palette;
    localStorage.removeItem('theme');
  });

  test('sends the palette and mode on screen', () => {
    document.documentElement.dataset.palette = 'sage';
    localStorage.setItem('theme', 'dark');
    expect(signInAppearance()).toEqual({
      echno_palette: 'sage',
      echno_mode: 'dark',
    });
  });

  test('falls back to Blueprint and the device setting', () => {
    document.documentElement.dataset.palette = 'neon';
    localStorage.setItem('theme', 'sepia');
    expect(signInAppearance()).toEqual({
      echno_palette: 'blueprint',
      echno_mode: 'system',
    });
  });

  test('the Keycloak theme knows every palette', () => {
    const script = readFileSync(
      path.resolve(
        import.meta.dirname,
        '../../keycloak-theme/echno/login/resources/js/appearance.js'
      ),
      'utf8'
    );
    for (const { id } of PALETTES) expect(script).toContain(`'${id}'`);
  });
});
