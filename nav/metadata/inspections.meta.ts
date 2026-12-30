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
import {
  CHECKLIST_READ_ACCESS,
  INSPECTION_EDIT_ACCESS,
  INSPECTION_READ_ACCESS,
  NCR_READ_ACCESS,
  OBSERVATION_READ_ACCESS,
  CHECKLIST_EDIT_ACCESS,
  INSPECTION_CREATE_ACCESS,
} from '../access/roles';
import type { MetadataRegistry } from '../types';

// Each row carries the permission its page reads, and the group carries none:
// Billing sits under the same group and any member may read it.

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
    pageAccess: INSPECTION_READ_ACCESS,
  },

  // ── module sections ───────────────────────────────────────────────────────
  'inspections-qa-qc': {
    label: 'QA/QC',
    icon: ClipboardCheck,
    breadcrumb: 'QA/QC',
    order: 2,
    access: INSPECTION_READ_ACCESS,
  },
  'inspections-safety': {
    label: 'Safety',
    icon: HardHat,
    breadcrumb: 'Safety',
    order: 3,
    access: INSPECTION_READ_ACCESS,
  },
  'inspections-ncr': {
    label: 'NCR / Defects',
    icon: ShieldAlert,
    breadcrumb: 'NCR / Defects',
    order: 4,
    access: NCR_READ_ACCESS,
  },
  'inspections-observations': {
    label: 'Observations',
    icon: Eye,
    breadcrumb: 'Observations',
    order: 5,
    access: OBSERVATION_READ_ACCESS,
  },
  'inspections-checklists': {
    label: 'Checklist Builder',
    icon: ClipboardList,
    breadcrumb: 'Checklists',
    order: 6,
    access: CHECKLIST_READ_ACCESS,
  },
  'inspections-reports': {
    label: 'Reports',
    icon: BarChart3,
    breadcrumb: 'Reports',
    order: 7,
    access: INSPECTION_READ_ACCESS,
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
  'inspections-new': {
    access: INSPECTION_CREATE_ACCESS,
    hideWhenLocked: true,
    label: 'New Inspection',
    sidebarHidden: true,
  },
  'inspections-[id]': {
    access: INSPECTION_READ_ACCESS,
    hideWhenLocked: true,
    label: 'Inspection',
    breadcrumb: 'Inspection',
    sidebarHidden: true,
  },
  'inspections-[id]-edit': {
    access: INSPECTION_EDIT_ACCESS,
    hideWhenLocked: true,
    label: 'Edit',
    sidebarHidden: true,
  },
  'inspections-[id]-run': {
    label: 'Run Inspection',
    breadcrumb: 'Run',
    sidebarHidden: true,
    access: INSPECTION_EDIT_ACCESS,
  },

  // ── nested detail routes (breadcrumbs only) ───────────────────────────────
  'inspections-checklists-[id]': {
    access: CHECKLIST_EDIT_ACCESS,
    hideWhenLocked: true,
    label: 'Builder',
    icon: LayoutDashboard,
    breadcrumb: 'Builder',
    sidebarHidden: true,
  },
  'inspections-ncr-[id]': {
    access: NCR_READ_ACCESS,
    hideWhenLocked: true,
    label: 'NCR',
    breadcrumb: 'NCR',
    sidebarHidden: true,
  },
} satisfies MetadataRegistry;
