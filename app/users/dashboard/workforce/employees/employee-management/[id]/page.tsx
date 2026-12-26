'use client';

import { use, useState } from 'react';
import { AssignManagerDialog } from '@/features/employee/components/employee-alert-dialogs';
import { User, Loader2, CalendarDays } from 'lucide-react';
import {
  useCurrentUserEmployee,
  useEmployees,
  useManagers,
} from '@tornotron/echno-core/employee/hooks';
import { useAssignManager } from '@tornotron/echno-core/employee/hooks';
import { useCurrentUserAccess } from '@tornotron/echno-core/access/hooks';
import { mayOpenScreen } from '@/features/access/lib/permissions';
import { routes } from '@/nav';
import { useProjectsByEmployee } from '@tornotron/echno-core/project/hooks';
import { EmployeeLeaveSection } from '@/features/leave/components/employee-leave-section';
import { EmployeeOverviewTab } from '@/features/employee/components/employee-overview-tab';
import { EmployeeErrorState } from '@/features/employee/components/employee-error-state';
import { EmployeeDetailsHeader } from '@/features/employee/components/employee-details-header';
import { toast } from '@/lib/styles/toast-styles';
import { AccessGate } from '@/components/common/access-gate';
import { EMPLOYEE_LIST_ACCESS } from '@/nav/access/roles';

interface EmployeeDetailPageProps {
  params: Promise<{
    id: string;
  }>;
}

function EmployeeDetailPageContent({ params }: EmployeeDetailPageProps) {
  const resolvedParams = use(params);
  const employeeId = Number.parseInt(resolvedParams.id);
  const { data: employees, isLoading, error } = useEmployees();
  const employee = employees?.find((e) => e.id === employeeId);
  const { data: managers = [], isLoading: managersLoading } = useManagers();
  const assignManagerMutation = useAssignManager();
  const { data: currentUserEmployee } = useCurrentUserEmployee();
  const [activeTab, setActiveTab] = useState<'overview' | 'leave'>('overview');
  const [showAssignManagerDialog, setShowAssignManagerDialog] = useState(false);

  // Projects
  const { data: employeeProjects, isLoading: projectsLoading } =
    useProjectsByEmployee(employeeId);

  // Roles are shown here read-only. They are changed on the organisation's
  // Roles & Permissions screen, which assigns through the access API and
  // checks that the caller may hand out each role; the link opens it on this
  // person, for a viewer who may open that screen at all. The employee read
  // names every role held, including ones the organisation made.
  const { access } = useCurrentUserAccess();

  if (isLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-500" />
      </div>
    );
  }

  if (error) {
    return <EmployeeErrorState employeeId={employeeId} variant="fetch-error" />;
  }

  if (!employee) {
    return <EmployeeErrorState employeeId={employeeId} variant="not-found" />;
  }

  const manageRolesHref =
    employee.organizationId && mayOpenScreen(access, employee.organizationId)
      ? `${routes.organizations.detail(employee.organizationId).href}?tab=access&person=${employee.id}`
      : undefined;

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <EmployeeDetailsHeader employee={employee} />

      {/* Tabs */}
      <div className="mb-6 border-b border-zinc-200 dark:border-zinc-800">
        <nav className="flex space-x-8">
          {[
            { id: 'overview' as const, label: 'Overview', icon: User },
            ...(currentUserEmployee?.id
              ? [{ id: 'leave' as const, label: 'Leave', icon: CalendarDays }]
              : []),
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center space-x-2 border-b-2 px-1 py-4 text-sm font-medium transition-colors ${
                activeTab === tab.id
                  ? 'border-primary text-primary'
                  : 'border-transparent text-zinc-600 hover:border-zinc-300 hover:text-zinc-900 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:text-zinc-100'
              } `}
            >
              <tab.icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <EmployeeOverviewTab
          employee={employee}
          employeeProjects={employeeProjects}
          projectsLoading={projectsLoading}
          roles={employee.accessRoles ?? []}
          manageRolesHref={manageRolesHref}
          onAssignManager={() => setShowAssignManagerDialog(true)}
        />
      )}

      {activeTab === 'leave' && currentUserEmployee?.id && (
        <EmployeeLeaveSection
          employeeId={employeeId}
          currentUserId={currentUserEmployee.id}
        />
      )}

      <AssignManagerDialog
        open={showAssignManagerDialog}
        onOpenChange={setShowAssignManagerDialog}
        managers={managers}
        managersLoading={managersLoading}
        currentEmployeeId={employee.id}
        defaultManagerId={employee.managerId}
        isPending={assignManagerMutation.isPending}
        onConfirm={(managerId) => {
          if (!employee.id) return;
          assignManagerMutation.mutate(
            { employeeId: employee.id, managerId },
            {
              onSuccess: (updatedEmployee) => {
                toast.success('Manager Assigned', {
                  description: `${updatedEmployee.managerName || 'Manager'} has been assigned successfully.`,
                });
                setShowAssignManagerDialog(false);
              },
              onError: (error) => {
                toast.error('Failed to assign manager', {
                  description: error.message,
                });
              },
            }
          );
        }}
      />
    </div>
  );
}

export default function EmployeeDetailPage(
  props: React.ComponentProps<typeof EmployeeDetailPageContent>
) {
  return (
    <AccessGate
      config={EMPLOYEE_LIST_ACCESS}
      subject="view employee records"
      allowed="roles your organization has given this permission"
      backHref={routes.href}
      backLabel="Back to Home"
    >
      <EmployeeDetailPageContent {...props} />
    </AccessGate>
  );
}
