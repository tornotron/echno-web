import type { AccessConfig } from '@/nav/access/roles';

/**
 * The access-matrix permissions the module's write endpoints ask, mirrored so
 * a screen withholds a button the backend would refuse. The backend stays the
 * judge: every decision it refuses comes back with its own outcome and
 * sentence. Read from the caller's access, so a role an organization edits
 * or creates counts.
 */

/** Upload tender files and confirm their classes: `document-ingestion:upload`. */
export const INGEST_UPLOAD_ACCESS: AccessConfig = {
  matrixPermission: 'document-ingestion:upload',
};

/** Accept, edit or reject candidates of every kind: `document-ingestion:review`. */
export const INGEST_REVIEW_ACCESS: AccessConfig = {
  matrixPermission: 'document-ingestion:review',
};

/** Review quality requirements only: `document-ingestion:review` or `review-quality`. */
export const INGEST_REVIEW_QUALITY_ACCESS: AccessConfig = {
  anyMatrixPermission: [
    'document-ingestion:review',
    'document-ingestion:review-quality',
  ],
};

/** Review drawings only: `document-ingestion:review` or `review-drawings`. */
export const INGEST_REVIEW_DRAWINGS_ACCESS: AccessConfig = {
  anyMatrixPermission: [
    'document-ingestion:review',
    'document-ingestion:review-drawings',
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
  matrixPermission: 'document-ingestion:apply',
};

/**
 * Turn AI reading on or off, set the monthly limit, and edit the company
 * profile and its evidence files: `document-ingestion:admin`.
 */
export const INGEST_ADMIN_ACCESS: AccessConfig = {
  matrixPermission: 'document-ingestion:admin',
};

/** Raise a project risk from a contract term or an obligation: `compliance:create`. */
export const INGEST_RISK_ACCESS: AccessConfig = {
  matrixPermission: 'compliance:create',
};

/**
 * Copy ITP rows into checklist templates: the inspections module's define
 * gate, `inspection-checklists:create` and `edit` together.
 */
export const INGEST_CHECKLIST_ACCESS: AccessConfig = {
  allMatrixPermissions: [
    'inspection-checklists:create',
    'inspection-checklists:edit',
  ],
};

/** Set or clear a person's judgement on a qualification requirement: `document-ingestion:apply`. */
export const INGEST_QUALIFICATION_ACCESS: AccessConfig = INGEST_APPLY_ACCESS;
