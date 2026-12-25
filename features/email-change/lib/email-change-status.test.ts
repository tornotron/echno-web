import { describe, expect, test } from 'bun:test';
import type { EmailChangeRequest } from '@tornotron/echno-core/email-change-requests/types';
import {
  currentRequest,
  looksLikeEmail,
  statusNote,
} from './email-change-status';

const base: EmailChangeRequest = {
  id: 'a',
  userId: 1,
  newEmail: 'new@example.com',
  status: 'PENDING',
};

describe('currentRequest', () => {
  test('nothing asked, nothing to show', () => {
    expect(currentRequest([])).toBeUndefined();
    expect(currentRequest(undefined)).toBeUndefined();
  });

  test('an open request wins over a newer closed one', () => {
    const rows: EmailChangeRequest[] = [
      { ...base, id: 'b', status: 'REJECTED' },
      { ...base, id: 'c', status: 'APPROVED' },
    ];
    expect(currentRequest(rows)?.id).toBe('c');
  });

  test('with nothing open, the newest is shown', () => {
    const rows: EmailChangeRequest[] = [
      { ...base, id: 'b', status: 'REJECTED' },
      { ...base, id: 'c', status: 'APPLIED' },
    ];
    expect(currentRequest(rows)?.id).toBe('b');
  });
});

describe('statusNote', () => {
  test('a rejection carries its reason', () => {
    expect(
      statusNote({
        ...base,
        status: 'REJECTED',
        rejectionReason: 'Use the work address',
      })
    ).toContain('Use the work address');
  });

  test('a pending request says an admin decides', () => {
    expect(statusNote(base)).toContain('System Admin');
  });
});

describe('looksLikeEmail', () => {
  test('accepts an address and refuses a word', () => {
    expect(looksLikeEmail(' a@b.co ')).toBe(true);
    expect(looksLikeEmail('asha')).toBe(false);
    expect(looksLikeEmail('a@b')).toBe(false);
  });
});
