/**
 * nav/access/roles.ts
 *
 * Role and permission type definitions for the navigation access control system.
 * Invalid roles/permissions fail at compile time via exhaustive literal types.
 */

import { OrgRole } from '@tornotron/echno-core/employee/types';
import type { AccessScope } from '@tornotron/echno-core/access/types';

// ---------------------------------------------------------------------------
// Roles
// ---------------------------------------------------------------------------

export type Role = 'admin' | 'manager' | 'employee';

export const ROLES = ['admin', 'manager', 'employee'] as const satisfies Role[];

// ---------------------------------------------------------------------------
// Permissions
// ---------------------------------------------------------------------------

export type Permission =
  | 'attendance:view'
  | 'attendance:manage'
  | 'employees:view'
  | 'employees:manage'
  | 'leaves:view'
  | 'leaves:manage'
  | 'leaves:approve'
  | 'projects:view'
  | 'projects:manage'
  | 'finance:view'
  | 'finance:manage'
  | 'resources:view'
  | 'resources:manage'
  | 'third-party:view'
  | 'third-party:manage'
  | 'organizations:view'
  | 'organizations:manage'
  | 'chat:view'
  | 'settings:view'
  | 'settings:manage'
  | 'inspections:read'
  | 'bim:view'
  | 'bim:manage'
  | 'toolbox-talks:read'
  | 'toolbox-talks:manage'
  | 'document-ingestion:read';

/** A permission on the backend's access matrix: `<area>:<action>`. */
export type MatrixPermission = `${string}:${string}`;

// ---------------------------------------------------------------------------
// Access config
// ---------------------------------------------------------------------------

export interface AccessConfig {
  /**
   * Roles explicitly allowed. If empty or undefined, all authenticated
   * users are allowed (subject to denyRoles).
   */
  allowRoles?: Role[];

  /** Roles explicitly denied. Takes precedence over allowRoles. */
  denyRoles?: Role[];

  /**
   * Backend org roles (from `Employee.orgRoles`) at least one of which the
   * reader must hold. Use this when the backend gates a page on a specific
   * Keycloak role such as `store-keeper` that the coarse `Role` tiers cannot
   * name. Evaluated in addition to `allowRoles`, never instead of it, and
   * matched exactly: a tier does not imply an org role, so an admin-tier
   * DIRECTOR does not pass a STORE_KEEPER gate. Fail-closed: when the caller
   * supplies no `orgRoles` in its context, a config that names any is denied.
   */
  allowOrgRoles?: OrgRole[];

  /** All listed permissions must be satisfied. */
  permissions?: Permission[];

  /**
   * A permission on the backend's access matrix, as `<area>:<action>` (for
   * example `assets:create`), that the reader must hold at some scope. Use it
   * where the backend guards the endpoint with `@access.can(area, action)`.
   * Checked against `GET /access/web/current-user-access`, not against roles,
   * so a role an organization made itself counts. Fail-closed: when the
   * caller supplies no `access` in its context, a config that names one is
   * denied.
   */
  matrixPermission?: MatrixPermission;

  /**
   * Further access-matrix permissions the reader must all hold, for a backend
   * guard that joins checks with `and` (for example
   * `inspection-checklists:create` and `:edit`). Evaluated with
   * `matrixPermission`, never instead of it.
   */
  allMatrixPermissions?: readonly MatrixPermission[];

  /**
   * Access-matrix permissions at least one of which the reader must hold,
   * for a backend guard that joins checks with `or`.
   */
  anyMatrixPermission?: readonly MatrixPermission[];

  /**
   * The scope the matrix grants above must cover. Set it to `ALL` where the
   * backend asks for a grant across every record of the organization (an
   * area told apart by project, or a `@leaveAccess`/`@teamAccess`
   * `acrossOrganization` check), so a grant on the reader's own records only
   * does not pass.
   */
  matrixScope?: AccessScope;

  /**
   * Count a matrix grant held on a single project, as well as one held
   * across the organization. Use it where the backend guards the endpoint
   * with `@access.canOnAnyProject(area, action)`, which passes for a member
   * whose role covers one project only. Ignored when `matrixProjectId` is set.
   */
  matrixAnyProject?: boolean;

  /**
   * The project a page belongs to. The matrix grants above then pass when
   * held across the organization or on this project, so a member with a role
   * on one project reaches that project's pages and no other's.
   */
  matrixProjectId?: number;

  /** Requires authentication but no specific role. Defaults to true for all nav items. */
  requireAuth?: boolean;
}

/**
 * Sign-in email change requests: listing and deciding them. Mirrors the
 * backend guard on `EmailChangeControllerWeb`, `team:manage-user-accounts`,
 * which the System Admin holds across the organization.
 */
export const EMAIL_CHANGE_ACCESS: AccessConfig = {
  matrixPermission: 'team:manage-user-accounts',
};

/** Open-access config constant (no restrictions). */
export const OPEN_ACCESS: AccessConfig = {} as const;

/** Admin-only access config constant. */
export const ADMIN_ONLY: AccessConfig = { allowRoles: ['admin'] } as const;

/** Manager and above access config constant. */
export const MANAGER_AND_ABOVE: AccessConfig = {
  allowRoles: ['admin', 'manager'],
} as const;

/**
 * The billing surface: every `/billing/subscriptions/web/*` and
 * `/billing/checkout/web/*` read is `org-admin:read` on the access matrix,
 * which only the System Admin holds among the starting roles.
 */
export const BILLING_ACCESS: AccessConfig = {
  matrixPermission: 'org-admin:read',
} as const;

// ---------------------------------------------------------------------------
// Access-matrix gates
// ---------------------------------------------------------------------------
//
// Each constant below names the permission the backend's
// `@access.can(area, action)` asks on one endpoint, and is read from
// `GET /access/web/current-user-access`, so a role an organization edits or
// creates counts. With the starting roles they admit the org roles the old
// gates named (`access-default-roles.test.ts`).

/**
 * Raising, changing and removing an issue: `issues:create`, `:edit` and
 * `:delete`. Every member reads issues, so these gate the affordance.
 */
export const ISSUE_CREATE_ACCESS: AccessConfig = {
  matrixPermission: 'issues:create',
} as const;

export const ISSUE_EDIT_ACCESS: AccessConfig = {
  matrixPermission: 'issues:edit',
} as const;

export const ISSUE_DELETE_ACCESS: AccessConfig = {
  matrixPermission: 'issues:delete',
} as const;

/** Changing a task, which rescheduling it on the Gantt chart does: `tasks:edit`. */
export const TASK_EDIT_ACCESS: AccessConfig = {
  matrixPermission: 'tasks:edit',
} as const;

/**
 * Adding someone to a project's team is `projects:create` on the backend and
 * removing them `projects:delete` (`POST`/`DELETE
 * /project/web/{projectId}/employees/{employeeId}`). The add dialog offers
 * the employee directory, so the screen also asks `EMPLOYEE_LIST_ACCESS`.
 */
export const PROJECT_TEAM_ADD_ACCESS: AccessConfig = {
  matrixPermission: 'projects:create',
} as const;

export const PROJECT_TEAM_REMOVE_ACCESS: AccessConfig = {
  matrixPermission: 'projects:delete',
} as const;

/**
 * Marking a project completed by hand: `projects:complete`, the System
 * Admin's alone among the starting roles.
 */
export const PROJECT_COMPLETE_ACCESS: AccessConfig = {
  matrixPermission: 'projects:complete',
} as const;

/**
 * Writing a project's risk register (`ProjectRiskControllerWeb`): adding and
 * importing are `compliance:create`, changing a risk `compliance:edit`,
 * deleting one `compliance:delete`. Any member reads it.
 */
export const RISK_CREATE_ACCESS: AccessConfig = {
  matrixPermission: 'compliance:create',
} as const;

export const RISK_EDIT_ACCESS: AccessConfig = {
  matrixPermission: 'compliance:edit',
} as const;

export const RISK_DELETE_ACCESS: AccessConfig = {
  matrixPermission: 'compliance:delete',
} as const;

/**
 * Construction invoices: every read on `ConstructionInvoiceControllerWeb`,
 * the PDF included, is `finance:read`; raising one is `finance:create`,
 * changing, submitting or cancelling one `finance:edit`, approving it
 * `finance:approve`.
 */
export const CONSTRUCTION_INVOICES_ACCESS: AccessConfig = {
  matrixPermission: 'finance:read',
} as const;

// Each finance write also asks finance:read: the forms load the record and
// a saved one opens on its detail page, both of which read.
export const FINANCE_CREATE_ACCESS: AccessConfig = {
  matrixPermission: 'finance:create',
  allMatrixPermissions: ['finance:read'],
} as const;

export const FINANCE_EDIT_ACCESS: AccessConfig = {
  matrixPermission: 'finance:edit',
  allMatrixPermissions: ['finance:read'],
} as const;

export const FINANCE_APPROVE_ACCESS: AccessConfig = {
  matrixPermission: 'finance:approve',
  allMatrixPermissions: ['finance:read'],
} as const;

/**
 * The asset register's writes, one per backend check (echno-backend #914):
 * registering an asset (and recording a movement) needs `assets:create`,
 * changing one `assets:edit`, removing one `assets:delete`. Any member reads
 * the register. Read from the access matrix, so whichever roles an
 * organization gives these to pass.
 */
export const ASSET_CREATE_ACCESS: AccessConfig = {
  matrixPermission: 'assets:create',
} as const;

// ---------------------------------------------------------------------------
// Stores and third-party registers, from the access matrix
// ---------------------------------------------------------------------------
//
// One constant per backend check. Each endpoint below is guarded with
// `@access.can(area, action)`, so these read the caller's access rather than
// their org roles, and a role an organization made itself counts. With the
// starting roles they admit the same people the old org-role gates did
// (`access-default-roles.test.ts` pins that).

/** Self-approval exemption on store documents (`SelfApprovalPolicy`). */
export const APPROVE_OWN_DOCUMENTS_ACCESS: AccessConfig = {
  matrixPermission: 'org-admin:approve-own-documents',
} as const;

/** The material catalogue and its stock figures. */
export const MATERIALS_READ_ACCESS: AccessConfig = {
  matrixPermission: 'materials:read',
} as const;

export const MATERIALS_CREATE_ACCESS: AccessConfig = {
  matrixPermission: 'materials:create',
} as const;

export const MATERIALS_EDIT_ACCESS: AccessConfig = {
  matrixPermission: 'materials:edit',
} as const;

/** Goods received notes. */
export const GOODS_RECEIPTS_READ_ACCESS: AccessConfig = {
  matrixPermission: 'goods-receipts:read',
} as const;

export const GOODS_RECEIPTS_CREATE_ACCESS: AccessConfig = {
  matrixPermission: 'goods-receipts:create',
} as const;

/** Indents. */
export const INDENTS_READ_ACCESS: AccessConfig = {
  matrixPermission: 'indents:read',
} as const;

export const INDENTS_CREATE_ACCESS: AccessConfig = {
  matrixPermission: 'indents:create',
} as const;

/** Purchase orders. */
export const PURCHASE_ORDERS_READ_ACCESS: AccessConfig = {
  matrixPermission: 'purchase-orders:read',
} as const;

export const PURCHASE_ORDERS_CREATE_ACCESS: AccessConfig = {
  matrixPermission: 'purchase-orders:create',
} as const;

/** Material consumption records. */
export const MATERIAL_CONSUMPTION_READ_ACCESS: AccessConfig = {
  matrixPermission: 'material-consumption:read',
} as const;

export const MATERIAL_CONSUMPTION_CREATE_ACCESS: AccessConfig = {
  matrixPermission: 'material-consumption:create',
} as const;

/**
 * Site transfers: reading, raising one, and working one in transit
 * (receiving, cancelling, moving its status), which the backend asks
 * `site-transfers:edit` for.
 */
export const SITE_TRANSFER_READ_ACCESS: AccessConfig = {
  matrixPermission: 'site-transfers:read',
} as const;

export const SITE_TRANSFER_CREATE_ACCESS: AccessConfig = {
  matrixPermission: 'site-transfers:create',
} as const;

export const SITE_TRANSFER_EDIT_ACCESS: AccessConfig = {
  matrixPermission: 'site-transfers:edit',
} as const;

/** Storage locations. */
export const STORAGE_LOCATION_READ_ACCESS: AccessConfig = {
  matrixPermission: 'storage-locations:read',
} as const;

export const STORAGE_LOCATION_CREATE_ACCESS: AccessConfig = {
  matrixPermission: 'storage-locations:create',
} as const;

export const STORAGE_LOCATION_EDIT_ACCESS: AccessConfig = {
  matrixPermission: 'storage-locations:edit',
} as const;

export const STORAGE_LOCATION_DELETE_ACCESS: AccessConfig = {
  matrixPermission: 'storage-locations:delete',
} as const;

/**
 * Stock adjustments sit in the `inventory` area: reading, raising and editing
 * a draft, approving or rejecting one (the backend also refuses the raiser,
 * see {@link APPROVE_OWN_DOCUMENTS_ACCESS}), and deleting one.
 */
export const STOCK_ADJUSTMENT_READ_ACCESS: AccessConfig = {
  matrixPermission: 'inventory:read',
} as const;

export const STOCK_ADJUSTMENT_CREATE_ACCESS: AccessConfig = {
  matrixPermission: 'inventory:create',
} as const;

export const STOCK_ADJUSTMENT_EDIT_ACCESS: AccessConfig = {
  matrixPermission: 'inventory:edit',
} as const;

export const STOCK_ADJUSTMENT_APPROVE_ACCESS: AccessConfig = {
  matrixPermission: 'inventory:approve',
} as const;

export const STOCK_ADJUSTMENT_DELETE_ACCESS: AccessConfig = {
  matrixPermission: 'inventory:delete',
} as const;

/**
 * The vendor register. Reading covers the list, detail, search and contacts;
 * the commercial detail (summary, tax identifiers, bank accounts, payment
 * terms) is `vendors:read-financials`. Adding, changing and removing a vendor
 * or any of its records is `vendors:create`, `:edit` and `:delete`.
 */
export const VENDOR_READ_ACCESS: AccessConfig = {
  matrixPermission: 'vendors:read',
} as const;

export const VENDOR_FINANCIALS_ACCESS: AccessConfig = {
  matrixPermission: 'vendors:read-financials',
} as const;

export const VENDOR_CREATE_ACCESS: AccessConfig = {
  matrixPermission: 'vendors:create',
} as const;

export const VENDOR_EDIT_ACCESS: AccessConfig = {
  matrixPermission: 'vendors:edit',
} as const;

export const VENDOR_DELETE_ACCESS: AccessConfig = {
  matrixPermission: 'vendors:delete',
} as const;

/** The labour register, one constant per mapping of `LabourControllerWeb`. */
export const LABOUR_READ_ACCESS: AccessConfig = {
  matrixPermission: 'labour:read',
} as const;

export const LABOUR_CREATE_ACCESS: AccessConfig = {
  matrixPermission: 'labour:create',
} as const;

export const LABOUR_EDIT_ACCESS: AccessConfig = {
  matrixPermission: 'labour:edit',
} as const;

export const LABOUR_DELETE_ACCESS: AccessConfig = {
  matrixPermission: 'labour:delete',
} as const;

/**
 * Sub-contracts sit in the `construction` area. Every member reads them
 * through the baseline; creating, changing and removing one is
 * `construction:create`, `:edit` and `:delete`.
 */
export const SUB_CONTRACT_CREATE_ACCESS: AccessConfig = {
  matrixPermission: 'construction:create',
} as const;

export const SUB_CONTRACT_EDIT_ACCESS: AccessConfig = {
  matrixPermission: 'construction:edit',
} as const;

export const SUB_CONTRACT_DELETE_ACCESS: AccessConfig = {
  matrixPermission: 'construction:delete',
} as const;

/** Reading the asset register and an asset's documents. */
export const ASSET_READ_ACCESS: AccessConfig = {
  matrixPermission: 'assets:read',
} as const;

/**
 * Running an inspection records results through `inspections:edit`, the same
 * permission editing one asks for. Inspections are told apart by project, so
 * the backend admits only a grant across the organization; a role held on a
 * single project does not pass.
 */
export const INSPECTION_EDIT_ACCESS: AccessConfig = {
  matrixPermission: 'inspections:edit',
  matrixScope: 'ALL',
} as const;

/**
 * Reading inspections and NCRs. The backend guards the lists and the records
 * with `@access.canOnAnyProject`, so a role on one project is enough.
 */
export const INSPECTION_READ_ACCESS: AccessConfig = {
  matrixPermission: 'inspections:read',
  matrixAnyProject: true,
} as const;

export const NCR_READ_ACCESS: AccessConfig = {
  matrixPermission: 'ncrs:read',
  matrixAnyProject: true,
} as const;

/**
 * The observation list and scheduling an inspection are plain `@access.can`
 * checks on an area told apart by project, so only a grant across the
 * organization counts.
 */
export const OBSERVATION_READ_ACCESS: AccessConfig = {
  matrixPermission: 'inspections:read',
  matrixScope: 'ALL',
} as const;

export const INSPECTION_CREATE_ACCESS: AccessConfig = {
  matrixPermission: 'inspections:create',
  matrixScope: 'ALL',
} as const;

/** The checklist templates, and saving one from the builder. */
export const CHECKLIST_READ_ACCESS: AccessConfig = {
  matrixPermission: 'inspection-checklists:read',
} as const;

export const CHECKLIST_EDIT_ACCESS: AccessConfig = {
  matrixPermission: 'inspection-checklists:edit',
  allMatrixPermissions: ['inspection-checklists:read'],
} as const;

/**
 * Creating a checklist, by hand or from a starter:
 * `inspection-checklists:create`. A new one opens in the builder, so the
 * reader must be able to edit it too.
 */
export const CHECKLIST_CREATE_ACCESS: AccessConfig = {
  matrixPermission: 'inspection-checklists:create',
  allMatrixPermissions: [
    'inspection-checklists:edit',
    'inspection-checklists:read',
  ],
} as const;

/** `POST` and `PATCH /project/web`: `projects:create` and `projects:edit`. */
export const PROJECT_CREATE_ACCESS: AccessConfig = {
  matrixPermission: 'projects:create',
} as const;

export const PROJECT_EDIT_ACCESS: AccessConfig = {
  matrixPermission: 'projects:edit',
} as const;

/** Raising a task: `tasks:create`. */
export const TASK_CREATE_ACCESS: AccessConfig = {
  matrixPermission: 'tasks:create',
} as const;

/**
 * Recording and changing an expense or a receipt: both controllers ask
 * `expenses:create` and `expenses:edit`. Every member reads them.
 */
export const EXPENSE_CREATE_ACCESS: AccessConfig = {
  matrixPermission: 'expenses:create',
} as const;

export const EXPENSE_EDIT_ACCESS: AccessConfig = {
  matrixPermission: 'expenses:edit',
} as const;

/** `POST` and `PUT /toolbox-talks/web`. */
export const TOOLBOX_TALK_CREATE_ACCESS: AccessConfig = {
  matrixPermission: 'toolbox-talks:create',
} as const;

export const TOOLBOX_TALK_EDIT_ACCESS: AccessConfig = {
  matrixPermission: 'toolbox-talks:edit',
} as const;

/**
 * Listing, reading and sending invitations: `team:invite` across the
 * organization, on every mapping of `InvitationControllerWeb`.
 */
export const INVITATION_ACCESS: AccessConfig = {
  matrixPermission: 'team:invite',
  matrixScope: 'ALL',
} as const;

/**
 * `PATCH /employee/web/{id}`: `team:edit` allowed for that employee. A person
 * holding it on their own record may change it; anyone else's needs the grant
 * across the organization.
 */
export const EMPLOYEE_EDIT_OWN_ACCESS: AccessConfig = {
  matrixPermission: 'team:edit',
} as const;

export const EMPLOYEE_EDIT_ACCESS: AccessConfig = {
  matrixPermission: 'team:edit',
  matrixScope: 'ALL',
} as const;

/** Changing an organization's profile: `org-profile:edit` in that organization. */
export const ORG_PROFILE_EDIT_ACCESS: AccessConfig = {
  matrixPermission: 'org-profile:edit',
} as const;

/** Starting a compliance analysis for a project. */
export const COMPLIANCE_GENERATE_ACCESS: AccessConfig = {
  matrixPermission: 'inspections:generate-compliance',
} as const;

/**
 * Sharing a file with the client or owner of its project, or stopping
 * (`PATCH /attachment/web/attachmentId/{id}/sharing`, echno-backend #1144).
 * The backend asks `documents:edit` across the organization, which every
 * member of staff holds through the baseline and a client or owner never does.
 */
export const DOCUMENT_SHARING_ACCESS: AccessConfig = {
  matrixPermission: 'documents:edit',
} as const;

/** Changing an asset. See {@link ASSET_CREATE_ACCESS}. */
export const ASSET_EDIT_ACCESS: AccessConfig = {
  matrixPermission: 'assets:edit',
} as const;

/** Removing an asset. See {@link ASSET_CREATE_ACCESS}. */
export const ASSET_DELETE_ACCESS: AccessConfig = {
  matrixPermission: 'assets:delete',
} as const;

/**
 * Leave across the whole organization: `GET /leave-calendar/web/organization`
 * and `/department`, `GET /leave-requests/web/organization`. The backend asks
 * `leave:read` and `@leaveAccess.acrossOrganization('read')`, a grant over
 * every employee, so a grant on one's own leave (the baseline's) does not
 * pass.
 */
export const LEAVE_ORG_ACCESS: AccessConfig = {
  matrixPermission: 'leave:read',
  matrixScope: 'ALL',
} as const;

/** Reading the leave policies: `leave-policies:read`. */
export const LEAVE_POLICIES_READ_ACCESS: AccessConfig = {
  matrixPermission: 'leave-policies:read',
} as const;

/** Changing a leave policy and its rules: `leave-policies:maintain`. */
export const LEAVE_POLICIES_MAINTAIN_ACCESS: AccessConfig = {
  matrixPermission: 'leave-policies:maintain',
} as const;

/** Creating a leave policy: `leave-policies:create`. */
export const LEAVE_POLICY_CREATE_ACCESS: AccessConfig = {
  matrixPermission: 'leave-policies:create',
} as const;

/**
 * Reading leave at any scope: `leave:read`. What `GET /earned-leave/web/settings`
 * asks.
 */
export const LEAVE_READ_ACCESS: AccessConfig = {
  matrixPermission: 'leave:read',
} as const;

/**
 * Adjusting leave balances: `leave:adjust-balances`. What approving or
 * rejecting an Earned Leave encashment and running the accrual ask.
 */
export const LEAVE_ADJUST_BALANCES_ACCESS: AccessConfig = {
  matrixPermission: 'leave:adjust-balances',
} as const;

/**
 * Changing attendance settings and shift timings: `working-time:edit` on
 * `AttendanceSettingsControllerWeb` and `ShiftTimingControllerWeb`.
 */
export const ATTENDANCE_CONFIG_ACCESS: AccessConfig = {
  matrixPermission: 'working-time:edit',
} as const;

/**
 * Shaping a project's schedule on `WbsElementControllerWeb`: adding or
 * importing activities is `wbs:create`, editing, moving and linking them
 * `wbs:edit`, deleting one `wbs:delete`. The `wbs` area is told apart by
 * project, and these handlers do not narrow to one, so the backend counts
 * only a grant across all records. Any member reads the schedule.
 */
export const SCHEDULE_CREATE_ACCESS: AccessConfig = {
  matrixPermission: 'wbs:create',
  matrixScope: 'ALL',
} as const;

export const SCHEDULE_EDIT_ACCESS: AccessConfig = {
  matrixPermission: 'wbs:edit',
  matrixScope: 'ALL',
} as const;

export const SCHEDULE_DELETE_ACCESS: AccessConfig = {
  matrixPermission: 'wbs:delete',
  matrixScope: 'ALL',
} as const;

/**
 * Recording a progress inspection against a schedule activity, and adding
 * its evidence: `progress:create` on `ProgressInspectionControllerWeb`, an
 * area told apart by project, so only a grant across all records counts. Any
 * member reads the records. The Work Progress module must also be enabled.
 */
export const PROGRESS_RECORD_ACCESS: AccessConfig = {
  matrixPermission: 'progress:create',
  matrixScope: 'ALL',
} as const;

// Contract billing has no gate here: every billing button reads the user's
// `progress-bills` permissions on the bill's project from the access matrix
// (features/contract-billing/lib/access.ts), because the server checks those
// permissions per project and a role name says nothing about either.

/**
 * The finance reports (trial balance, profit and loss, balance sheet):
 * `finance:read` on every mapping of `ReportControllerWeb`. The Home
 * dashboard's income and expense figures read the profit and loss report, so
 * they follow this gate.
 */
export const FINANCE_REPORTS_ACCESS: AccessConfig = {
  matrixPermission: 'finance:read',
} as const;

/**
 * The finance ledger pages whose list endpoints ask `finance:read`:
 * construction payments, customer invoices, budgets (per-project cost
 * control), chart of accounts, journal entries, cost categories and finance
 * settings.
 */
export const FINANCE_LEDGER_ACCESS: AccessConfig = {
  matrixPermission: 'finance:read',
} as const;

/** Payables (`/payables/web`): reading them is `payables:read`. */
export const PAYABLES_ACCESS: AccessConfig = {
  matrixPermission: 'payables:read',
} as const;

/** Raising a payable: `payables:create`. */
export const PAYABLES_CREATE_ACCESS: AccessConfig = {
  matrixPermission: 'payables:create',
  allMatrixPermissions: ['payables:read'],
} as const;

/** Recording a payment against a payable: `payables:edit`. */
export const PAYABLES_EDIT_ACCESS: AccessConfig = {
  matrixPermission: 'payables:edit',
  allMatrixPermissions: ['payables:read'],
} as const;

/**
 * Reading the employee directory (`GET /employee/web` and
 * `/employee/web/paginated`): `team:read` with
 * `@teamAccess.acrossOrganization('read')`, a grant over every employee. The
 * baseline's grant on one's own record does not pass, so the Employees menu
 * item is shown only to those who can read the whole directory.
 */
export const EMPLOYEE_LIST_ACCESS: AccessConfig = {
  matrixPermission: 'team:read',
  matrixScope: 'ALL',
} as const;

/**
 * Reading every leave request in the organization
 * (`/leave-requests/web/organization`): as {@link LEAVE_ORG_ACCESS}.
 */
export const LEAVE_ORG_READ_ACCESS: AccessConfig = {
  matrixPermission: 'leave:read',
  matrixScope: 'ALL',
} as const;

/** The computer vision settings: `vision:settings-manage`. */
export const VISION_SETTINGS_ACCESS: AccessConfig = {
  matrixPermission: 'vision:settings-manage',
} as const;

/**
 * Starting or changing the organization's plan at checkout, choosing the free
 * plan and cancelling: `org-admin:create`.
 */
export const BILLING_CHECKOUT_ACCESS: AccessConfig = {
  matrixPermission: 'org-admin:create',
  // The upgrade path runs through the billing page, which reads.
  allMatrixPermissions: ['org-admin:read'],
} as const;

/**
 * Subscribing to a paid plan: {@link BILLING_CHECKOUT_ACCESS} opens the
 * session and the mandate, and verifying the payment asks `org-admin:approve`.
 */
export const BILLING_PAY_ACCESS: AccessConfig = {
  matrixPermission: 'org-admin:create',
  allMatrixPermissions: ['org-admin:read', 'org-admin:approve'],
} as const;

/**
 * Changing the organization's dataset consent or its document numbering:
 * `org-admin:edit`.
 */
export const ORG_ADMIN_EDIT_ACCESS: AccessConfig = {
  matrixPermission: 'org-admin:edit',
} as const;

/** Reading the organization's document numbering: `org-admin:read`. */
export const ORG_ADMIN_READ_ACCESS: AccessConfig = {
  matrixPermission: 'org-admin:read',
} as const;

/**
 * Approving or rejecting a document reversal: `document-reversals:approve`.
 * Every member reads them and may ask on their own document.
 */
export const REVERSAL_DECIDE_ACCESS: AccessConfig = {
  matrixPermission: 'document-reversals:approve',
} as const;

/**
 * Payment reversals (`/finance/payment-reversals/web`). Every endpoint is
 * guarded with `@access.canOnAnyProject`, so a grant on one project is
 * enough. By default a project manager raises a request, a finance manager
 * approves it, and the management director gives the second approval on a
 * payment touching more than one bill; each organization can move these to
 * other roles.
 */
export const PAYMENT_REVERSALS_READ_ACCESS: AccessConfig = {
  matrixPermission: 'payment-reversals:read',
  matrixAnyProject: true,
} as const;

/** Raising a payment reversal request, and withdrawing one's own: `payment-reversals:create`. */
export const PAYMENT_REVERSAL_CREATE_ACCESS: AccessConfig = {
  matrixPermission: 'payment-reversals:create',
  matrixAnyProject: true,
} as const;

/** The first approval, and rejecting a pending request: `payment-reversals:approve`. */
export const PAYMENT_REVERSAL_APPROVE_ACCESS: AccessConfig = {
  matrixPermission: 'payment-reversals:approve',
  matrixAnyProject: true,
} as const;

/**
 * The second approval on a payment touching more than one bill, and rejecting
 * a request waiting for it: `payment-reversals:approve-multi-bill`.
 */
export const PAYMENT_REVERSAL_SECOND_APPROVAL_ACCESS: AccessConfig = {
  matrixPermission: 'payment-reversals:approve-multi-bill',
  matrixAnyProject: true,
} as const;

/**
 * Leaving a remark on a task, inspection or bill: `client-remarks:create`,
 * held by the client or owner role. The remark goes to the person
 * responsible for the item.
 */
export const CLIENT_REMARK_CREATE_ACCESS: AccessConfig = {
  matrixPermission: 'client-remarks:create',
} as const;

/** Reading the client remarks on a project's items: `client-remarks:read`. */
export const CLIENT_REMARK_READ_ACCESS: AccessConfig = {
  matrixPermission: 'client-remarks:read',
} as const;

/**
 * Resolving a client remark with a note: `client-remarks:resolve`. The server
 * also asks that the remark went to the caller or that they may change the
 * item.
 */
export const CLIENT_REMARK_RESOLVE_ACCESS: AccessConfig = {
  matrixPermission: 'client-remarks:resolve',
} as const;

/** Uploading a BIM model and approving its proposed hierarchy: `bim:create`, `bim:approve`. */
export const BIM_UPLOAD_ACCESS: AccessConfig = {
  matrixPermission: 'bim:create',
} as const;

export const BIM_APPROVE_ACCESS: AccessConfig = {
  matrixPermission: 'bim:approve',
} as const;

// ---------------------------------------------------------------------------
// Role -> permission mapping
// ---------------------------------------------------------------------------

/**
 * The permissions each role grants, so `AccessConfig.permissions` has real
 * data to check against instead of always seeing an empty set (the bug this
 * closes: `permissions` was declared on `AccessConfig` but nothing ever
 * populated `AccessContext.permissions`, so it silently never gated anything).
 *
 * There is no fine-grained per-user permission source yet (only `orgRoles`
 * from the employee record) — the backend has no permissions endpoint or
 * claim to read. Until that exists, this is a role-derived stand-in: every
 * authenticated role gets `inspections:read` since the actual gate for a
 * disabled/unentitled module is the moduleId check in `evaluate.ts`, backed
 * by the backend's enabled-module descriptor, not this permission. This
 * mapping only needs to be real business policy once a role or user should
 * be denied a permission other roles hold; today none is.
 */
export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  admin: [
    'inspections:read',
    'bim:view',
    'bim:manage',
    'toolbox-talks:read',
    'toolbox-talks:manage',
    'document-ingestion:read',
  ],
  manager: [
    'inspections:read',
    'bim:view',
    'bim:manage',
    'toolbox-talks:read',
    'toolbox-talks:manage',
    'document-ingestion:read',
  ],
  employee: [
    'inspections:read',
    'bim:view',
    'toolbox-talks:read',
    'document-ingestion:read',
  ],
};

/** Returns the permissions granted to a role, or none for an unauthenticated user. */
export function getPermissionsForRole(role?: Role): Permission[] {
  if (!role) return [];
  return ROLE_PERMISSIONS[role];
}

/**
 * The holiday calendar and working week (`HolidayControllerWeb`): declaring a
 * holiday is `working-time:create`, changing one or the working week
 * `working-time:edit`, removing one `working-time:delete`. Every member reads
 * them.
 */
export const HOLIDAY_CREATE_ACCESS: AccessConfig = {
  matrixPermission: 'working-time:create',
} as const;

export const HOLIDAY_EDIT_ACCESS: AccessConfig = {
  matrixPermission: 'working-time:edit',
} as const;

export const HOLIDAY_DELETE_ACCESS: AccessConfig = {
  matrixPermission: 'working-time:delete',
} as const;

/** The holiday calendar page, for a reader who may change any of it. */
export const HOLIDAY_MANAGE_ACCESS: AccessConfig = {
  anyMatrixPermission: [
    'working-time:create',
    'working-time:edit',
    'working-time:delete',
  ],
} as const;
