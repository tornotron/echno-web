import {
  holdsPermission,
  holdsPermissionOnProject,
  type CurrentUserAccess,
} from '@tornotron/echno-core/access/types';

/** The access matrix area of contract billing: "Contractor Bills". */
export const BILLING_AREA = 'progress-bills';

/**
 * What the signed-in user may do on one project's bills, one flag per
 * `progress-bills` action the server checks:
 *
 * - `edit`: the contract's BOQ and deduction rules, and naming the project's
 *   payment authorizer;
 * - `prepare`: opening, editing, submitting and cancelling a bill, its
 *   documents and notes;
 * - `verify`: the joint measurement, verifying, returning a bill, and the
 *   milestone requirements;
 * - `certify`: manual adjustments and certifying;
 * - `approve`: final approval and raising a payment.
 *
 * The second signature on a payment is not here: the server says per reader
 * whether they hold it (`readerIsAuthorizer`), by either route.
 */
export interface BillingPermissions {
  edit: boolean;
  prepare: boolean;
  verify: boolean;
  certify: boolean;
  approve: boolean;
}

/**
 * Reads {@link BillingPermissions} off the user's access, the way the server
 * decides it: a grant held across the organization, or one held on the
 * project the bill or contract sits on. Contractor bills are told apart by
 * project on the server, so a role an organization gave on one project counts
 * on that project's bills and no other. A contract on no project counts only
 * a grant across the organization. While the access loads, nothing is held.
 */
export function billingPermissions(
  access: CurrentUserAccess | undefined,
  projectId?: number | null
): BillingPermissions {
  const holds = (action: string) =>
    projectId === undefined || projectId === null
      ? holdsPermission(access, BILLING_AREA, action)
      : holdsPermissionOnProject(access, projectId, BILLING_AREA, action);
  return {
    edit: holds('edit'),
    prepare: holds('prepare'),
    verify: holds('verify'),
    certify: holds('certify'),
    approve: holds('approve'),
  };
}
