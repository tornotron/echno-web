import {
  BarChart3,
  ClipboardCheck,
  ClipboardList,
  Eye,
  FileCheck2,
  HardHat,
  LayoutDashboard,
  ShieldAlert,
} from 'lucide-react';
import type { AccessConfig } from '../access/roles';
import type { MetadataRegistry } from '../types';

/**
 * The permissions the backend's list endpoints ask for. Each row carries its
 * own, and the group carries none: Billing sits under the same group and any
 * member may read it.
 *
 * The inspection and NCR lists are guarded with `@access.canOnAnyProject`, so
 * a role on one project is enough. The observation list is a plain
 * `@access.can` on an area told apart by project, which counts only a grant
 * on every record of the organization.
 */
const INSPECTIONS_READ: AccessConfig = {
  matrixPermission: 'inspections:read',
  matrixAnyProject: true,
};
const NCRS_READ: AccessConfig = {
  matrixPermission: 'ncrs:read',
  matrixAnyProject: true,
};
const OBSERVATIONS_READ: AccessConfig = {
  matrixPermission: 'inspections:read',
  matrixScope: 'ALL',
};
const CHECKLISTS_READ: AccessConfig = {
  matrixPermission: 'inspection-checklists:read',
};

export const inspectionsMetadata = {
  // ── module root ───────────────────────────────────────────────────────────
  inspections: {
    label: 'Inspections',
    icon: ClipboardCheck,
    section: 'inspections',
    order: 4,
    breadcrumb: 'Inspections',
    moduleId: 'inspections',
    lockWhenChildless: true,
  },

  // ── module sections ───────────────────────────────────────────────────────
  'inspections-qa-qc': {
    label: 'QA/QC',
    icon: ClipboardCheck,
    breadcrumb: 'QA/QC',
    order: 2,
    access: INSPECTIONS_READ,
  },
  'inspections-safety': {
    label: 'Safety',
    icon: HardHat,
    breadcrumb: 'Safety',
    order: 3,
    access: INSPECTIONS_READ,
  },
  'inspections-ncr': {
    label: 'NCR / Defects',
    icon: ShieldAlert,
    breadcrumb: 'NCR / Defects',
    order: 4,
    access: NCRS_READ,
  },
  'inspections-observations': {
    label: 'Observations',
    icon: Eye,
    breadcrumb: 'Observations',
    order: 5,
    access: OBSERVATIONS_READ,
  },
  'inspections-checklists': {
    label: 'Checklist Builder',
    icon: ClipboardList,
    breadcrumb: 'Checklists',
    order: 6,
    access: CHECKLISTS_READ,
  },
  'inspections-reports': {
    label: 'Reports',
    icon: BarChart3,
    breadcrumb: 'Reports',
    order: 7,
    access: INSPECTIONS_READ,
  },

  // ── contract billing (Work Progress module) ──────────────────────────────
  // Running account and milestone bills, moved here from Finance. Any member
  // reads them; the steps are gated per action on the pages. Hidden for an
  // organization without MODULE_WORK_PROGRESS.
  'inspections-billing': {
    label: 'Billing',
    icon: FileCheck2,
    breadcrumb: 'Billing',
    description:
      'Running account and milestone bills from contractors, by project, through measurement and certification to payment.',
    order: 8,
    moduleId: 'work-progress',
  },
  'inspections-billing-projects': {
    label: 'Projects',
    sidebarHidden: true,
    nonInteractive: true,
  },
  'inspections-billing-projects-[id]': {
    label: 'Project',
    sidebarHidden: true,
  },
  'inspections-billing-contracts': {
    label: 'Contracts',
    sidebarHidden: true,
    nonInteractive: true,
  },
  'inspections-billing-contracts-[id]': {
    label: 'Contract',
    sidebarHidden: true,
  },
  'inspections-billing-bills': {
    label: 'Bills',
    sidebarHidden: true,
    nonInteractive: true,
  },
  'inspections-billing-bills-[id]': { label: 'Bill', sidebarHidden: true },

  // ── inspection detail / create / edit ─────────────────────────────────────
  'inspections-new': { label: 'New Inspection', sidebarHidden: true },
  'inspections-[id]': {
    label: 'Inspection',
    breadcrumb: 'Inspection',
    sidebarHidden: true,
  },
  'inspections-[id]-edit': { label: 'Edit', sidebarHidden: true },
  'inspections-[id]-run': {
    label: 'Run Inspection',
    breadcrumb: 'Run',
    sidebarHidden: true,
    access: { matrixPermission: 'inspections:edit', matrixScope: 'ALL' },
  },

  // ── nested detail routes (breadcrumbs only) ───────────────────────────────
  'inspections-checklists-[id]': {
    label: 'Builder',
    icon: LayoutDashboard,
    breadcrumb: 'Builder',
    sidebarHidden: true,
  },
  'inspections-ncr-[id]': {
    label: 'NCR',
    breadcrumb: 'NCR',
    sidebarHidden: true,
  },
} satisfies MetadataRegistry;
