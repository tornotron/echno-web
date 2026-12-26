import {
  Users,
  Calendar,
  CalendarDays,
  LayoutDashboard,
  FileText,
  TrendingUp,
  Settings,
} from 'lucide-react';
import type { MetadataRegistry } from '../types';
import {
  EMPLOYEE_LIST_ACCESS,
  LEAVE_POLICIES_READ_ACCESS,
  MANAGER_AND_ABOVE,
  INVITATION_ACCESS,
} from '../access/roles';
import { HOLIDAY_MANAGE_ACCESS } from '@/nav/access/roles';

export const workforceMetadata = {
  workforce: {
    label: 'Workforce',
    icon: Users,
    nonInteractive: true,
    section: 'workforce',
    order: 5,
  },

  // ── employees ─────────────────────────────────────────────────────────────
  'workforce-employees': {
    label: 'Employees',
    icon: Users,
    order: 1,
    access: EMPLOYEE_LIST_ACCESS,
  },
  'workforce-employees-employee-management': {
    access: EMPLOYEE_LIST_ACCESS,
    hideWhenLocked: true,
    label: 'Employee Management',
    sidebarHidden: true,
    breadcrumb: 'Employee Management',
  },
  'workforce-employees-employee-management-[id]': {
    access: EMPLOYEE_LIST_ACCESS,
    hideWhenLocked: true,
    label: 'Employee',
    sidebarHidden: true,
  },
  'workforce-employees-employee-management-[id]-edit': {
    label: 'Edit',
    sidebarHidden: true,
  },
  'workforce-employees-invitations': {
    access: INVITATION_ACCESS,
    hideWhenLocked: true,
    label: 'Invitations',
    sidebarHidden: true,
  },
  'workforce-employees-invitations-new': {
    access: INVITATION_ACCESS,
    hideWhenLocked: true,
    label: 'New Invitation',
    sidebarHidden: true,
  },
  'workforce-employees-invitations-[id]': {
    access: INVITATION_ACCESS,
    hideWhenLocked: true,
    label: 'Invitation',
    sidebarHidden: true,
  },
  'workforce-employees-email-changes': {
    label: 'Email Change Requests',
    sidebarHidden: true,
  },

  // ── leaves ────────────────────────────────────────────────────────────────
  // Organisation-wide leave: analytics, the approvals queue, quotas and
  // policies. Hidden from employees, whose own leave now lives under My
  // Attendance. The gate is a navigation concern only; the pages below remain
  // reachable by direct link. A role below manager that holds
  // `leave-policies:read` is offered the Policies page in this row's place.
  'workforce-leaves': {
    label: 'Employee Leave',
    icon: Calendar,
    breadcrumb: 'Leaves',
    order: 2,
    access: MANAGER_AND_ABOVE,
    yieldsToOpenPages: true,
  },
  'workforce-leaves-manage': {
    label: 'Leave Dashboard',
    icon: LayoutDashboard,
    order: 1,
  },
  'workforce-leaves-manage-requests': {
    label: 'Requests',
    icon: FileText,
    order: 1,
  },
  'workforce-leaves-manage-requests-[id]': {
    label: 'Leave Request',
    sidebarHidden: true,
  },
  'workforce-leaves-manage-calendar': {
    label: 'Calendar',
    icon: Calendar,
    order: 2,
  },
  'workforce-leaves-manage-balance': {
    label: 'Balance',
    icon: TrendingUp,
    order: 3,
  },
  'workforce-leaves-manage-policies': {
    label: 'Leave Policies',
    breadcrumb: 'Policies',
    icon: Settings,
    order: 4,
    access: LEAVE_POLICIES_READ_ACCESS,
  },
  'workforce-leaves-manage-holidays': {
    label: 'Holidays',
    icon: CalendarDays,
    order: 5,
    access: HOLIDAY_MANAGE_ACCESS,
  },
} satisfies MetadataRegistry;
