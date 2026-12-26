'use client';

import { useRouter } from 'next/navigation';
import { OrgGuard, PageHeader } from '@/components/common';
import { useCurrentUserEmployee } from '@tornotron/echno-core/employee/hooks';
import {
  useOrganizationRequests,
  useAllLeavePolicies,
} from '@tornotron/echno-core/leave/hooks';
import { LeaveOverview } from '@/features/leave/components/leave-overview';
import { LeaveCharts } from '@/features/leave/components/leave-charts';
import { Button } from '@/components/shadcn/button';
import { LayoutDashboard } from 'lucide-react';
import { routes } from '@/nav';
import { AccessGate } from '@/components/common/access-gate';
import { LEAVE_ORG_READ_ACCESS } from '@/nav/access/roles';

function LeaveOverviewPageContent() {
  const router = useRouter();
  const { data: employee, isLoading: employeeLoading } =
    useCurrentUserEmployee();
  const {
    data: orgRequests,
    isLoading: requestsLoading,
    error,
  } = useOrganizationRequests();
  const { data: policies } = useAllLeavePolicies();

  return (
    <OrgGuard
      isLoading={employeeLoading || requestsLoading}
      error={error}
      organizationId={employee?.organizationId}
    >
      <div className="space-y-4 sm:space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <PageHeader
            title="Leave Overview"
            description="Organisation-wide leave analytics and upcoming schedules"
          />
          <Button
            onClick={() => router.push(routes.workforce.leaves.manage.href)}
          >
            <LayoutDashboard className="mr-2 h-4 w-4" />
            Leave Dashboard
          </Button>
        </div>
        <LeaveOverview requests={orgRequests ?? []} policies={policies ?? []} />
        <LeaveCharts requests={orgRequests ?? []} />
      </div>
    </OrgGuard>
  );
}

export default function LeaveOverviewPage() {
  return (
    <AccessGate
      config={LEAVE_ORG_READ_ACCESS}
      subject="view leave across the organization"
      allowed="roles your organization has given this permission"
      backHref={routes.href}
      backLabel="Back to Home"
    >
      <LeaveOverviewPageContent />
    </AccessGate>
  );
}
