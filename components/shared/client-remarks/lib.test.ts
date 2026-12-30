import { describe, expect, test } from 'bun:test';
import {
  ClientRemarkItemType,
  ClientRemarkStatus,
  type ClientRemark,
} from '@tornotron/echno-core/client-remarks/types';
import { holdMessage, mayResolve, usableNote } from './lib';

function remark(overrides: Partial<ClientRemark>): ClientRemark {
  return {
    id: 'r',
    itemType: ClientRemarkItemType.task,
    itemId: '1',
    itemLabel: 'Pour the slab',
    body: 'Low on grid C',
    status: ClientRemarkStatus.open,
    routedToMe: false,
    ...overrides,
  };
}

describe('holdMessage', () => {
  test('nothing open holds nothing', () => {
    expect(holdMessage(ClientRemarkItemType.task, [])).toBeNull();
  });

  test('names the oldest open remark and how to lift the hold', () => {
    const message = holdMessage(ClientRemarkItemType.inspection, [
      remark({ authorName: 'Later', createdAt: '2026-12-30T11:00:00' }),
      remark({ authorName: 'Asha', createdAt: '2026-12-30T09:00:00' }),
    ]);
    expect(message).toContain(
      'This inspection has an open client remark from Asha'
    );
    expect(message).toContain('1 more open remark)');
    expect(message).toContain('Resolve it with a note');
  });
});

describe('mayResolve', () => {
  test('the person it went to, or someone who may change the item, with the resolve grant', () => {
    expect(mayResolve({ routedToMe: true }, true, false)).toBe(true);
    expect(mayResolve({ routedToMe: false }, true, true)).toBe(true);
    expect(mayResolve({ routedToMe: false }, true, false)).toBe(false);
    expect(mayResolve({ routedToMe: true }, false, true)).toBe(false);
  });
});

describe('usableNote', () => {
  test('a blank note is not enough', () => {
    expect(usableNote('   ')).toBeNull();
    expect(usableNote(' Relevelled ')).toBe('Relevelled');
  });
});
