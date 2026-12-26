'use client';

import { useMemo } from 'react';
import { PageHeader, OrgGuard } from '@/components/common';
import { useEmployees } from '@tornotron/echno-core/employee/hooks';
import { useUser } from '@tornotron/echno-core/user/hooks';
import { EmployeeOverview } from '@/features/employee/components/employee-overview';
import { EmployeeCharts } from '@/features/employee/components/employee-charts';
import { EmployeeEmptyState } from '@/features/employee/components/employee-empty-state';
import { AccessGate } from '@/components/common/access-gate';
import { EMPLOYEE_LIST_ACCESS } from '@/nav/access/roles';
import { routes } from '@/nav';

function EmployeesPageContent() {
  const { data: user, isLoading: isUserLoading } = useUser();
  const { data: employees, isLoading, error } = useEmployees();

  const list = useMemo(
    () =>
      (employees ?? []).filter(
        (emp) => emp.organizationId === user?.defaultOrganizationId
      ),
    [employees, user?.defaultOrganizationId]
  );

  return (
    <OrgGuard
      isLoading={isUserLoading || isLoading}
      error={error}
      organizationId={user?.defaultOrganizationId}
    >
      {list.length === 0 ? (
        <EmployeeEmptyState />
      ) : (
        <div className="space-y-4 sm:space-y-6">
          <PageHeader
            title="Employee Overview"
            description="Workforce insights and analytics for your organization"
          />
          <EmployeeOverview employees={list} />
          <EmployeeCharts employees={list} />
        </div>
      )}
    </OrgGuard>
  );
}

export default function EmployeesPage() {
  return (
    <AccessGate
      config={EMPLOYEE_LIST_ACCESS}
      subject="view the employee directory"
      allowed="roles your organization has given this permission"
      backHref={routes.href}
      backLabel="Back to Home"
    >
      <EmployeesPageContent />
    </AccessGate>
  );
}
