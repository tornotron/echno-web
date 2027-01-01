import { beforeEach, describe, expect, test } from 'bun:test';
import {
  parseProjectId,
  pickDefaultProject,
  readLastProject,
  rememberLastProject,
} from './default-project';

const projects = [
  { id: 3, status: 'closed' },
  { id: 5, status: 'open' },
  { id: 8, status: 'open' },
];

describe('pickDefaultProject', () => {
  test('the link wins over the project last used', () => {
    expect(pickDefaultProject(projects, { fromUrl: 8, lastUsed: 3 })).toBe(8);
  });

  test('without a link it opens on the project last used', () => {
    expect(pickDefaultProject(projects, { lastUsed: 3 })).toBe(3);
  });

  test('a project the person cannot open is passed over', () => {
    expect(pickDefaultProject(projects, { fromUrl: 99, lastUsed: 8 })).toBe(8);
    expect(pickDefaultProject(projects, { fromUrl: 99, lastUsed: 98 })).toBe(5);
  });

  test('a first visit opens on a project with work under way', () => {
    expect(pickDefaultProject(projects)).toBe(5);
  });

  test('with none under way it opens on the first', () => {
    expect(pickDefaultProject([{ id: 3, status: 'closed' }, { id: 4 }])).toBe(
      3
    );
  });

  test('with no project there is nothing to open', () => {
    expect(pickDefaultProject([], { fromUrl: 3 })).toBeUndefined();
  });
});

test('only a whole positive number is a project id', () => {
  expect(parseProjectId('12')).toBe(12);
  for (const raw of [null, undefined, '', '0', '-4', '1.5', 'abc', '12x']) {
    expect(parseProjectId(raw)).toBeUndefined();
  }
});

describe('the project last used', () => {
  beforeEach(() => globalThis.localStorage?.clear());

  test('is read back after it is remembered', () => {
    expect(readLastProject()).toBeUndefined();
    rememberLastProject(5);
    expect(readLastProject()).toBe(5);
  });
});
