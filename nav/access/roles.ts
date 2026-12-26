/**
 * nav/access/roles.ts
 *
 * Role and permission type definitions for the navigation access control system.
 * Invalid roles/permissions fail at compile time via exhaustive literal types.
 */

import { OrgRole } from '@tornotron/echno-core/employee/types';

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
  | 'inspections:manage'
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
 * The store documents (materials, goods receipts, purchase orders, indents,
 * site transfers, material consumptions). Mirrors the backend read threshold
 * settled on echno-backend #650: `store-keeper`, `project-manager` or
 * `system-admin`. Anyone else 403s on the list endpoint, so the sidebar must
 * not offer them the link.
 */
export const STORES_ACCESS: AccessConfig = {
  allowOrgRoles: [
    OrgRole.STORE_KEEPER,
    OrgRole.PROJECT_MANAGER,
    OrgRole.SYSTEM_ADMIN,
  ],
} as const;

/**
 * The billing surface. The backend gates every `/billing/subscriptions/web/*`
 * and `/billing/checkout/web/*` call to `system-admin` (echno-web #456), a
 * narrower set than the `admin` tier (which also holds directors), so this
 * names the org role exactly.
 */
export const BILLING_ACCESS: AccessConfig = {
  allowOrgRoles: [OrgRole.SYSTEM_ADMIN],
} as const;

// ---------------------------------------------------------------------------
// Roles-matrix gates (echno-backend #853)
// ---------------------------------------------------------------------------
//
// Each constant below names, as exact org roles, the guard the backend puts on
// one row of the roles matrix (echno-docs, admin guide, "Roles and
// permissions"). They are written against org roles rather than the coarse
// `Role` tiers because the tiers are lossy: `manager` also holds SITE_MANAGER
// and HR_ADMIN and `admin` also holds DIRECTOR, none of which the backend
// admits on these rows. A gate on the tier would offer a button that 403s.

/**
 * Writes on projects, tasks and issues: `hasAnyOrgRoleForCurrentTenant(
 * 'system-admin','project-manager')` on create, update and delete. Reads on
 * all three are open to any member, so this gates the affordance, not the page.
 */
export const PROJECT_WRITE_ACCESS: AccessConfig = {
  allowOrgRoles: [OrgRole.SYSTEM_ADMIN, OrgRole.PROJECT_MANAGER],
} as const;

/**
 * Construction invoices. Every mapping on `ConstructionInvoiceControllerWeb`,
 * the list and the PDF included, is `system-admin` or `project-manager`, so
 * this gates the whole surface: list, detail, forms and the download.
 */
export const CONSTRUCTION_INVOICES_ACCESS: AccessConfig = {
  allowOrgRoles: [OrgRole.SYSTEM_ADMIN, OrgRole.PROJECT_MANAGER],
} as const;

/**
 * Creating, editing and deleting a storage location is `system-admin` alone
 * on the backend. Reading the list is the stores tier ({@link STORES_ACCESS}).
 */
export const STORAGE_LOCATION_WRITE_ACCESS: AccessConfig = {
  allowOrgRoles: [OrgRole.SYSTEM_ADMIN],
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

/**
 * Removing a labour record or a sub-contract, one per backend check on the
 * access matrix (`labour:delete`, and `construction:delete` for sub-contracts).
 */
export const LABOUR_DELETE_ACCESS: AccessConfig = {
  matrixPermission: 'labour:delete',
} as const;

export const SUB_CONTRACT_DELETE_ACCESS: AccessConfig = {
  matrixPermission: 'construction:delete',
} as const;

/**
 * Running an inspection records results through `inspections:edit`, the same
 * permission editing one asks for.
 */
export const INSPECTION_EDIT_ACCESS: AccessConfig = {
  matrixPermission: 'inspections:edit',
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
 * Raising a site transfer, and recording what arrived or cancelling one in
 * transit: `system-admin` or `store-keeper`, since both ends of a transfer are
 * worked by a store. Reading one is the stores tier ({@link STORES_ACCESS}).
 */
export const SITE_TRANSFER_WRITE_ACCESS: AccessConfig = {
  allowOrgRoles: [OrgRole.SYSTEM_ADMIN, OrgRole.STORE_KEEPER],
} as const;

/**
 * Approving, rejecting or deleting a stock adjustment. Raising and editing a
 * draft, and reading the list, is the stores tier ({@link STORES_ACCESS});
 * the decision is the narrower pair, and the backend also refuses the raiser.
 */
export const STOCK_ADJUSTMENT_DECIDE_ACCESS: AccessConfig = {
  allowOrgRoles: [OrgRole.SYSTEM_ADMIN, OrgRole.PROJECT_MANAGER],
} as const;

/**
 * Reading the vendor register (list, detail, search and contacts). The store
 * reads who delivers and how to reach them; the commercial detail on a vendor
 * (summary, tax identifiers, bank accounts, payment terms) and every write is
 * {@link VENDOR_WRITE_ACCESS}.
 */
export const VENDOR_READ_ACCESS: AccessConfig = {
  allowOrgRoles: [OrgRole.SYSTEM_ADMIN, OrgRole.STORE_KEEPER],
} as const;

/** Creating, editing and deleting a vendor, and its commercial detail. */
export const VENDOR_WRITE_ACCESS: AccessConfig = {
  allowOrgRoles: [OrgRole.SYSTEM_ADMIN],
} as const;

/**
 * The labour register, reads and writes alike: `system-admin` or `hr-admin`
 * on every mapping of `LabourControllerWeb`.
 */
export const LABOUR_ACCESS: AccessConfig = {
  allowOrgRoles: [OrgRole.SYSTEM_ADMIN, OrgRole.HR_ADMIN],
} as const;

/**
 * Leave across the whole organization: `GET /leave-calendar/web/organization`
 * and `/department`, `GET /leave-requests/web/organization`, and the leave
 * policies. `system-admin` or `hr-admin`; the admin and manager tiers both get
 * this wrong, since HR admins sit in the manager tier and directors in admin.
 */
export const LEAVE_ORG_ACCESS: AccessConfig = {
  allowOrgRoles: [OrgRole.SYSTEM_ADMIN, OrgRole.HR_ADMIN],
} as const;

/** Creating a leave policy is `system-admin` alone; editing is {@link LEAVE_ORG_ACCESS}. */
export const LEAVE_POLICY_CREATE_ACCESS: AccessConfig = {
  allowOrgRoles: [OrgRole.SYSTEM_ADMIN],
} as const;

/**
 * Changing attendance settings and shift timings: the backend's
 * `canConfigureAttendance`, `system-admin` or `hr-admin` by default.
 */
export const ATTENDANCE_CONFIG_ACCESS: AccessConfig = {
  allowOrgRoles: [OrgRole.SYSTEM_ADMIN, OrgRole.HR_ADMIN],
} as const;

/**
 * Shaping a project's schedule: adding, editing and deleting WBS activities
 * and linking them. `system-admin` or `project-manager` on every write of
 * `WbsElementControllerWeb`; any member reads the schedule.
 */
export const SCHEDULE_WRITE_ACCESS: AccessConfig = {
  allowOrgRoles: [OrgRole.SYSTEM_ADMIN, OrgRole.PROJECT_MANAGER],
} as const;

/**
 * Recording a progress inspection against a schedule activity, and adding
 * its evidence: `system-admin`, `project-manager` or `site-engineer` on
 * `ProgressInspectionControllerWeb`, the project team that keeps the actuals.
 * Any member reads the records. The Work Progress module must also be
 * enabled for the organization.
 */
export const PROGRESS_RECORD_ACCESS: AccessConfig = {
  allowOrgRoles: [
    OrgRole.SYSTEM_ADMIN,
    OrgRole.PROJECT_MANAGER,
    OrgRole.SITE_ENGINEER,
  ],
} as const;

// Contract billing has no gate here: every billing button reads the user's
// `progress-bills` permissions on the bill's project from the access matrix
// (features/contract-billing/lib/access.ts), because the server checks those
// permissions per project and a role name says nothing about either.

/**
 * Creating, editing and deleting a sub-contract is `system-admin` or
 * `project-manager`. Any member reads them.
 */
export const SUB_CONTRACT_WRITE_ACCESS: AccessConfig = {
  allowOrgRoles: [OrgRole.SYSTEM_ADMIN, OrgRole.PROJECT_MANAGER],
} as const;

/**
 * The finance reports (trial balance, profit and loss, balance sheet):
 * `system-admin` or `project-manager` on every mapping of
 * `ReportControllerWeb`. The Home dashboard's income and expense figures read
 * the profit and loss report, so they follow this gate.
 */
export const FINANCE_REPORTS_ACCESS: AccessConfig = {
  allowOrgRoles: [OrgRole.SYSTEM_ADMIN, OrgRole.PROJECT_MANAGER],
} as const;

/**
 * The finance ledger pages whose list endpoints admit `system-admin` or
 * `project-manager` only: construction payments, customer invoices, budgets
 * (per-project cost control), chart of accounts, journal entries, cost
 * categories and finance settings.
 */
export const FINANCE_LEDGER_ACCESS: AccessConfig = {
  allowOrgRoles: [OrgRole.SYSTEM_ADMIN, OrgRole.PROJECT_MANAGER],
} as const;

/** Payables (`/payables/web`): `system-admin` only. */
export const PAYABLES_ACCESS: AccessConfig = {
  allowOrgRoles: [OrgRole.SYSTEM_ADMIN],
} as const;

/**
 * Reading the employee directory (`GET /employee/web` and
 * `/employee/web/paginated`): `system-admin`, `hr-admin` or
 * `project-manager`. Anyone else gets a 403, so the Employees menu item is
 * shown only to these roles.
 */
export const EMPLOYEE_LIST_ACCESS: AccessConfig = {
  allowOrgRoles: [
    OrgRole.SYSTEM_ADMIN,
    OrgRole.HR_ADMIN,
    OrgRole.PROJECT_MANAGER,
  ],
} as const;

/**
 * Reading every leave request in the organization
 * (`/leave-requests/web/organization`): `system-admin` or `hr-admin`.
 */
export const LEAVE_ORG_READ_ACCESS: AccessConfig = {
  allowOrgRoles: [OrgRole.SYSTEM_ADMIN, OrgRole.HR_ADMIN],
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
    'inspections:manage',
    'bim:view',
    'bim:manage',
    'toolbox-talks:read',
    'toolbox-talks:manage',
    'document-ingestion:read',
  ],
  manager: [
    'inspections:read',
    'inspections:manage',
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
