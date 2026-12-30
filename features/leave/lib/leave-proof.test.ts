import { describe, expect, test } from 'bun:test';
import {
  MAX_PROOF_BYTES,
  proofFileIssue,
  proofPrompt,
  proofTag,
} from './leave-proof';

function file(name: string, type: string, size: number): File {
  const f = new File(['x'], name, { type });
  Object.defineProperty(f, 'size', { value: size });
  return f;
}

describe('proofFileIssue', () => {
  test('accepts a PDF, JPEG or PNG within the limit', () => {
    expect(proofFileIssue(file('a.pdf', 'application/pdf', 2048))).toBeNull();
    expect(proofFileIssue(file('a.jpg', 'image/jpeg', 2048))).toBeNull();
    expect(
      proofFileIssue(file('a.png', 'image/png', MAX_PROOF_BYTES))
    ).toBeNull();
  });

  test('refuses another type, an empty file and one over 10 MB', () => {
    expect(proofFileIssue(file('a.docx', 'application/msword', 10))).toContain(
      'not a PDF'
    );
    expect(proofFileIssue(file('a.pdf', 'application/pdf', 0))).toContain(
      'empty'
    );
    expect(
      proofFileIssue(file('a.pdf', 'application/pdf', MAX_PROOF_BYTES + 1))
    ).toContain('10 MB');
  });
});

describe('proofTag', () => {
  test('tags only the types that ask for proof', () => {
    expect(proofTag({ requiresAttachment: false })).toBe('');
    expect(proofTag({ requiresAttachment: true })).toBe('proof required');
    expect(
      proofTag({ requiresAttachment: true, attachmentRequiredAfterDays: 2 })
    ).toBe('proof required over 2 days');
  });
});

describe('proofPrompt', () => {
  test('names the document the policy asks for', () => {
    expect(
      proofPrompt({
        leaveTypeName: 'Paternity Leave',
        supportingDocumentNote:
          'Birth certificate or hospital discharge summary',
      })
    ).toBe(
      'Paternity Leave needs proof: attach Birth certificate or hospital discharge summary. PDF, JPEG or PNG, up to 10 MB each.'
    );
  });

  test('falls back to a supporting document and states the threshold', () => {
    expect(
      proofPrompt({
        leaveTypeName: 'Casual Leave',
        attachmentRequiredAfterDays: 3,
      })
    ).toBe(
      'Casual Leave needs proof for leave longer than 3 days: attach a supporting document. PDF, JPEG or PNG, up to 10 MB each.'
    );
  });
});
