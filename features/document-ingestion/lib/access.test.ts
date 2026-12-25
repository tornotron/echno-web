import { describe, expect, test } from 'bun:test';
import { OrgRole } from '@tornotron/echno-core/employee/types';
import { can } from '@/nav/access/evaluate';
import {
  INGEST_CHECKLIST_ACCESS,
  INGEST_UPLOAD_ACCESS,
  reviewAccessFor,
} from './access';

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

  test('a site engineer uploads and reviews drawings only', () => {
    const site = [OrgRole.SITE_ENGINEER];
    expect(can(INGEST_UPLOAD_ACCESS, site)).toBe(true);
    expect(can(reviewAccessFor('DRAWING'), site)).toBe(true);
    expect(can(reviewAccessFor('QUALITY_REQUIREMENT'), site)).toBe(false);
  });
});
