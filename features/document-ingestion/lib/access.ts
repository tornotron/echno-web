import { OrgRole } from '@tornotron/echno-core/employee/types';
import type { AccessConfig } from '@/nav/access/roles';

/**
 * The org-role gates of the module's write endpoints, mirrored so a screen
 * withholds a button the backend would refuse. The backend stays the judge:
 * every decision it refuses comes back with its own outcome and sentence.
 * The roles follow the backend's starting role templates
 * (`role-template-grants-document-ingestion.csv`).
 */

/** Upload tender files and confirm their classes: `document-ingestion:upload`. */
export const INGEST_UPLOAD_ACCESS: AccessConfig = {
  allowOrgRoles: [
    OrgRole.SYSTEM_ADMIN,
    OrgRole.PROJECT_MANAGER,
    OrgRole.QA_ENGINEER,
    OrgRole.SITE_ENGINEER,
  ],
};

/** Accept, edit or reject candidates of every kind: `document-ingestion:review`. */
export const INGEST_REVIEW_ACCESS: AccessConfig = {
  allowOrgRoles: [OrgRole.SYSTEM_ADMIN, OrgRole.PROJECT_MANAGER],
};

/** Review quality requirements only: `document-ingestion:review` or `review-quality`. */
export const INGEST_REVIEW_QUALITY_ACCESS: AccessConfig = {
  allowOrgRoles: [
    OrgRole.SYSTEM_ADMIN,
    OrgRole.PROJECT_MANAGER,
    OrgRole.QA_ENGINEER,
  ],
};

/** Review drawings only: `document-ingestion:review` or `review-drawings`. */
export const INGEST_REVIEW_DRAWINGS_ACCESS: AccessConfig = {
  allowOrgRoles: [
    OrgRole.SYSTEM_ADMIN,
    OrgRole.PROJECT_MANAGER,
    OrgRole.SITE_ENGINEER,
  ],
};

/** The review gate for a candidate kind: the narrower permissions widen it for their own kind. */
export function reviewAccessFor(kind: string | undefined): AccessConfig {
  if (kind === 'QUALITY_REQUIREMENT') return INGEST_REVIEW_QUALITY_ACCESS;
  if (kind === 'DRAWING') return INGEST_REVIEW_DRAWINGS_ACCESS;
  return INGEST_REVIEW_ACCESS;
}

/** Write accepted values to live records: `document-ingestion:apply`. */
export const INGEST_APPLY_ACCESS: AccessConfig = {
  allowOrgRoles: [OrgRole.SYSTEM_ADMIN, OrgRole.PROJECT_MANAGER],
};

/**
 * Turn AI reading on or off, set the monthly limit, and edit the company
 * profile and its evidence files: `document-ingestion:admin`.
 */
export const INGEST_ADMIN_ACCESS: AccessConfig = {
  allowOrgRoles: [OrgRole.SYSTEM_ADMIN],
};

/** Raise a project risk from a contract term or an obligation: `compliance:create`. */
export const INGEST_RISK_ACCESS: AccessConfig = {
  allowOrgRoles: [OrgRole.SYSTEM_ADMIN, OrgRole.PROJECT_MANAGER],
};

/**
 * Copy ITP rows into checklist templates: the inspections module's define
 * gate (`inspection-checklists:create` and `edit`), held by the system admin
 * and the QA engineer.
 */
export const INGEST_CHECKLIST_ACCESS: AccessConfig = {
  allowOrgRoles: [OrgRole.SYSTEM_ADMIN, OrgRole.QA_ENGINEER],
};

/** Set or clear a person's judgement on a qualification requirement: `document-ingestion:apply`. */
export const INGEST_QUALIFICATION_ACCESS: AccessConfig = INGEST_APPLY_ACCESS;
