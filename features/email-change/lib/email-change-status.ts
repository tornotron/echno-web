import type {
  EmailChangeRequest,
  EmailChangeStatus,
} from '@tornotron/echno-core/email-change-requests/types';

/** How each status reads on screen. */
export const STATUS_LABEL: Record<EmailChangeStatus, string> = {
  PENDING: 'Waiting for approval',
  APPROVED: 'Approved, being applied',
  APPLIED: 'Changed',
  REJECTED: 'Rejected',
  CANCELLED: 'Cancelled',
  FAILED: 'Could not be applied',
  UNKNOWN: 'Unknown',
};

/**
 * The request the profile card speaks about: the open one when there is one,
 * otherwise the newest, so a rejection or a failure is still explained until
 * the person asks again. `requests` arrive newest first.
 */
export function currentRequest(
  requests: readonly EmailChangeRequest[] | undefined
): EmailChangeRequest | undefined {
  if (!requests?.length) return undefined;
  return (
    requests.find((r) => r.status === 'PENDING' || r.status === 'APPROVED') ??
    requests[0]
  );
}

/** The sentence under the status for the person who asked. */
export function statusNote(request: EmailChangeRequest): string {
  switch (request.status) {
    case 'PENDING': {
      return `You asked to sign in with ${request.newEmail}. A System Admin has to approve it before anything changes.`;
    }
    case 'APPROVED': {
      return `Approved. Your sign-in address is being changed to ${request.newEmail}; this takes a minute or two.`;
    }
    case 'APPLIED': {
      return `You now sign in with ${request.newEmail}.`;
    }
    case 'REJECTED': {
      return request.rejectionReason
        ? `Your request to use ${request.newEmail} was rejected: ${request.rejectionReason}`
        : `Your request to use ${request.newEmail} was rejected.`;
    }
    case 'CANCELLED': {
      return `You cancelled your request to use ${request.newEmail}.`;
    }
    case 'FAILED': {
      return request.failureReason
        ? `Your request to use ${request.newEmail} was approved but could not be applied: ${request.failureReason}`
        : `Your request to use ${request.newEmail} was approved but could not be applied.`;
    }
    default: {
      return `Your request to use ${request.newEmail}.`;
    }
  }
}

/** A loose shape check before the server's; the server decides. */
export function looksLikeEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}
