import { describe, expect, test } from 'bun:test';
import { OrgRole } from '@tornotron/echno-core/employee/types';
import { can as canFor } from '@/nav/access/evaluate';
import type { AccessConfig } from '@/nav/access/roles';
import { startingAccess } from '@/test/starting-access';
import {
  INGEST_CHECKLIST_ACCESS,
  INGEST_UPLOAD_ACCESS,
  reviewAccessFor,
} from './access';

const can = (config: AccessConfig, roles: OrgRole[]) =>
  canFor(config, roles, startingAccess(roles));

// Written against the wire string so the test fails if core drops the role.
const QA = 'QA_ENGINEER' as OrgRole;

describe('ingestion gates follow the backend starting roles', () => {
  test('a QA engineer uploads, reviews quality requirements and copies ITP rows', () => {
    expect(can(INGEST_UPLOAD_ACCESS, [QA])).toBe(true);
    expect(can(reviewAccessFor('QUALITY_REQUIREMENT'), [QA])).toBe(true);
    expect(can(INGEST_CHECKLIST_ACCESS, [QA])).toBe(true);
  });

  test('a QA engineer reviews no other kind', () => {
    expect(can(reviewAccessFor('DRAWING'), [QA])).toBe(false);
    expect(can(reviewAccessFor('PROJECT_FIELD'), [QA])).toBe(false);
  });

  test('a custom role holding the permission passes without the org role', () => {
    const access = {
      organizationId: 1,
      employeeId: 1,
      grants: { 'document-ingestion:review-drawings': ['ALL' as const] },
      projectGrants: {},
    };
    expect(canFor(reviewAccessFor('DRAWING'), [], access)).toBe(true);
    expect(canFor(reviewAccessFor('PROJECT_FIELD'), [], access)).toBe(false);
  });

  test('a site engineer uploads and reviews drawings only', () => {
    const site = [OrgRole.SITE_ENGINEER];
    expect(can(INGEST_UPLOAD_ACCESS, site)).toBe(true);
    expect(can(reviewAccessFor('DRAWING'), site)).toBe(true);
    expect(can(reviewAccessFor('QUALITY_REQUIREMENT'), site)).toBe(false);
  });
});
