import { describe, expect, test } from 'bun:test';
import { matchRoute, resolveCrumb } from '@/nav';

const BASE = '/users/dashboard';

describe('resolveCrumb', () => {
  test('a folder name shared by two routes follows the address', () => {
    expect(resolveCrumb(`${BASE}/projects`)).toMatchObject({
      label: 'Projects',
      isNonInteractive: false,
    });
    expect(resolveCrumb(`${BASE}/inspections/billing/projects`)).toMatchObject({
      label: 'Projects',
      isNonInteractive: true,
    });
  });

  test('a folder without a page is text', () => {
    for (const path of [
      'resources',
      'third-party',
      'workforce',
      'inspections/billing/contracts',
      'inspections/billing/bills',
    ]) {
      expect(resolveCrumb(`${BASE}/${path}`).isNonInteractive).toBe(true);
    }
  });

  test('Finance has a page, so it is a link', () => {
    expect(resolveCrumb(`${BASE}/finance`).isNonInteractive).toBe(false);
  });

  test('users and dashboard are left out', () => {
    expect(resolveCrumb('/users').hidden).toBe(true);
    expect(resolveCrumb(BASE).hidden).toBe(true);
  });

  test('action segments keep their short names', () => {
    expect(resolveCrumb(`${BASE}/resources/indents/new`).label).toBe('New');
  });

  test('an address outside the nav tree is named from its segment', () => {
    expect(resolveCrumb('/profile/some-thing')).toEqual({
      label: 'Some thing',
      hidden: false,
      isNonInteractive: false,
    });
  });
});

describe('matchRoute', () => {
  test('a static folder wins over [id]', () => {
    expect(matchRoute(`${BASE}/inspections/new`)?.id).toBe('inspections-new');
    expect(matchRoute(`${BASE}/inspections/12`)?.id).toBe('inspections-[id]');
  });
});
