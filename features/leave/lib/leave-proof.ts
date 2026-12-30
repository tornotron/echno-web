/**
 * Proof documents on a leave request (a birth certificate, a discharge
 * summary). A leave type whose policy sets `requiresAttachment` cannot be
 * submitted without one: Maternity and Paternity by default, and any type an
 * administrator turns the setting on for.
 *
 * The limits mirror the backend's `LeaveRequestDocuments`: PDF, JPEG or PNG,
 * at most 10 MB each.
 */
import type { LeavePolicy } from '@tornotron/echno-core/leave/types';

/** The file types the backend accepts, as an `accept` attribute. */
export const PROOF_ACCEPT = 'application/pdf,image/jpeg,image/png';

const PROOF_TYPES = new Set(PROOF_ACCEPT.split(','));

/** The largest proof file the backend accepts. */
export const MAX_PROOF_BYTES = 10 * 1024 * 1024;

/**
 * Why a file cannot be attached as proof, or `null` when it can.
 */
export function proofFileIssue(file: File): string | null {
  if (!PROOF_TYPES.has(file.type.toLowerCase())) {
    return `${file.name} is not a PDF, JPEG or PNG`;
  }
  if (file.size <= 0) {
    return `${file.name} is empty`;
  }
  if (file.size > MAX_PROOF_BYTES) {
    return `${file.name} is over the 10 MB limit`;
  }
  return null;
}

/**
 * The short tag shown beside a leave type in the type list, or `''` for a type
 * that asks for no proof.
 */
export function proofTag(
  policy: Pick<
    LeavePolicy,
    'requiresAttachment' | 'attachmentRequiredAfterDays'
  >
): string {
  if (!policy.requiresAttachment) return '';
  const after = policy.attachmentRequiredAfterDays;
  return after === undefined || after === null
    ? 'proof required'
    : `proof required over ${after} ${after === 1 ? 'day' : 'days'}`;
}

/**
 * What the employee is asked to attach, from the policy's supporting-document
 * note where it has one.
 */
export function proofPrompt(
  policy: Pick<
    LeavePolicy,
    'leaveTypeName' | 'supportingDocumentNote' | 'attachmentRequiredAfterDays'
  >
): string {
  const what = policy.supportingDocumentNote?.trim()
    ? policy.supportingDocumentNote.trim()
    : 'a supporting document';
  const after = policy.attachmentRequiredAfterDays;
  const when =
    after === undefined || after === null
      ? ''
      : ` for leave longer than ${after} ${after === 1 ? 'day' : 'days'}`;
  return `${policy.leaveTypeName} needs proof${when}: attach ${what}. PDF, JPEG or PNG, up to 10 MB each.`;
}
