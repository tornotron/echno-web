'use client';

import { useMemo } from 'react';
import { Mail, MailCheck, UserPlus, Users } from 'lucide-react';
import { PageHeader, OrgGuard } from '@/components/common';
import { useEmployees } from '@tornotron/echno-core/employee/hooks';
import { useUser } from '@tornotron/echno-core/user/hooks';
import { EmployeeOverview } from '@/features/employee/components/employee-overview';
import { EmployeeCharts } from '@/features/employee/components/employee-charts';
import { EmployeeEmptyState } from '@/features/employee/components/employee-empty-state';
import { AccessGate } from '@/components/common/access-gate';
import {
  EMAIL_CHANGE_ACCESS,
  EMPLOYEE_LIST_ACCESS,
  INVITATION_ACCESS,
} from '@/nav/access/roles';
import { routes } from '@/nav';
import { useCan } from '@/hooks/use-can';
import { ActionRibbon } from '@/components/shared/action-ribbon';
import { AttentionCard } from '@/components/shared/attention-card';
import { selectWorkforceAttention } from '@/lib/dashboard/attention';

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

  // The gates the overview's Quick Actions card used; inviting is the gate
  // of the invitation form.
  const { allowed: canInvite } = useCan(INVITATION_ACCESS);
  const { allowed: canReviewEmailChanges } = useCan(EMAIL_CHANGE_ACCESS);
  const { allowed: canList } = useCan(EMPLOYEE_LIST_ACCESS);
  const attention = useMemo(() => selectWorkforceAttention(list), [list]);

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
          <ActionRibbon
            label="Workforce actions"
            actions={[
              {
                label: 'Invite Person',
                icon: UserPlus,
                href: routes.workforce.employees.invitations.new,
                hidden: !canInvite,
              },
              {
                label: 'View Invitations',
                icon: Mail,
                href: routes.workforce.employees.invitations.href,
                hidden: !canInvite,
              },
              {
                label: 'Email Change Requests',
                icon: MailCheck,
                href: routes.workforce.employees.emailChanges,
                hidden: !canReviewEmailChanges,
              },
              {
                label: 'View Employees',
                icon: Users,
                href: routes.workforce.employees.employeeManagement.href,
                hidden: !canList,
              },
            ]}
          />
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            <div className="min-w-0 xl:col-span-2">
              <EmployeeOverview employees={list} />
            </div>
            {/* Information column: operations live on the action ribbon. */}
            <AttentionCard
              data-testid="workforce-attention"
              description="Suspended, on probation or on leave"
              items={attention.items}
              total={attention.total}
              emptyText="Everyone is active"
            />
          </div>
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
