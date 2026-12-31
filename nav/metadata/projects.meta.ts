import { AlertCircle, FolderKanban, ListTodo } from 'lucide-react';
import type { MetadataRegistry } from '../types';
import {
  ISSUE_CREATE_ACCESS,
  ISSUE_EDIT_ACCESS,
  PROJECT_CREATE_ACCESS,
  PROJECT_EDIT_ACCESS,
  TASK_CREATE_ACCESS,
  TASK_EDIT_ACCESS,
} from '../access/roles';

// Raising and editing an issue are `issues:create` and `issues:edit` on the
// access matrix. The lists and the detail stay open to any member.
//
// The group opens on the Projects overview, then lists the three
// organisation-wide lists the overview links to, so they are one click away
// from anywhere in the app.

export const projectsMetadata = {
  // ── module root ───────────────────────────────────────────────────────────
  projects: {
    label: 'Projects',
    icon: FolderKanban,
    section: 'projects',
    order: 3,
    breadcrumb: 'Projects',
  },
  'projects-all-projects': {
    label: 'All Projects',
    icon: FolderKanban,
    breadcrumb: 'All Projects',
    order: 1,
  },
  'projects-all-projects-new': {
    access: PROJECT_CREATE_ACCESS,
    hideWhenLocked: true,
    label: 'New Project',
    sidebarHidden: true,
  },
  'projects-all-tasks': {
    label: 'All Tasks',
    icon: ListTodo,
    breadcrumb: 'Tasks',
    order: 2,
  },
  'projects-all-issues': {
    label: 'All Issues',
    icon: AlertCircle,
    breadcrumb: 'Issues',
    order: 3,
  },

  // ── project detail ────────────────────────────────────────────────────────
  'projects-all-projects-[id]': {
    label: 'Project',
    sidebarHidden: true,
  },
  'projects-all-projects-[id]-edit': {
    access: PROJECT_EDIT_ACCESS,
    hideWhenLocked: true,
    label: 'Edit',
    sidebarHidden: true,
  },
  'projects-all-projects-[id]-bim': {
    label: 'BIM',
    breadcrumb: 'BIM',
    sidebarHidden: true,
    moduleId: 'bim',
    access: { permissions: ['bim:view'] },
  },

  'projects-all-projects-[id]-compliance': {
    label: 'Compliance',
    breadcrumb: 'Compliance',
    sidebarHidden: true,
    moduleId: 'inspections',
    // The compliance inspections are read with @access.canOnAnyProject; the
    // page itself checks the grant on its own project.
    access: { matrixPermission: 'inspections:read', matrixAnyProject: true },
  },

  // ── project tasks ─────────────────────────────────────────────────────────
  'projects-all-projects-[id]-tasks': {
    label: 'Tasks',
    sidebarHidden: true,
  },
  'projects-all-projects-[id]-tasks-new': {
    access: TASK_CREATE_ACCESS,
    hideWhenLocked: true,
    label: 'New Task',
    sidebarHidden: true,
  },
  'projects-all-projects-[id]-tasks-[taskId]': {
    label: 'Task',
    sidebarHidden: true,
  },
  'projects-all-projects-[id]-tasks-[taskId]-edit': {
    access: TASK_EDIT_ACCESS,
    hideWhenLocked: true,
    label: 'Edit',
    sidebarHidden: true,
  },

  // ── project issues ────────────────────────────────────────────────────────
  'projects-all-projects-[id]-issues': {
    label: 'Issues',
    sidebarHidden: true,
  },
  'projects-all-projects-[id]-issues-new': {
    access: ISSUE_CREATE_ACCESS,
    hideWhenLocked: true,
    label: 'New Issue',
    sidebarHidden: true,
  },
  'projects-all-projects-[id]-issues-[issueId]': {
    label: 'Issue',
    sidebarHidden: true,
  },
  'projects-all-projects-[id]-issues-[issueId]-edit': {
    access: ISSUE_EDIT_ACCESS,
    hideWhenLocked: true,
    label: 'Edit',
    sidebarHidden: true,
  },
} satisfies MetadataRegistry;
