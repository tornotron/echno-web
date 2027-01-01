'use client';

import { StatTile, StatTileGrid } from '@/components/shared/stat-tiles';
import { useCallback, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/shadcn/button';
import { Badge } from '@/components/shadcn/badge';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/shadcn/tabs';
import { PageHeader, OrgGuard } from '@/components/common';
import {
  MyRequestsTab,
  ApprovalsTab,
  AllRequestsTab,
} from '@/features/leave/components/leave-requests-tabs';
import {
  usePendingApprovalsCount,
  useEmployeeRequests,
} from '@tornotron/echno-core/leave/hooks';
import { useQuery } from '@tanstack/react-query';
import { leaveKeys } from '@tornotron/echno-core/leave/hooks/keys';
import { leaveService } from '@tornotron/echno-core/leave/services';
import { useCan } from '@/hooks/use-can';
import {
  LEAVE_ADJUST_BALANCES_ACCESS,
  LEAVE_ORG_ACCESS,
} from '@/nav/access/roles';
import { EncashmentQueue } from '@/features/leave/components/earned-leave/encashment-queue';
import { useLeaveRole } from '@/hooks/leave/use-leave-role';
import { shouldOfferApprovalQueue } from '@/features/leave/lib/approval-gate';
import { useCurrentUserEmployee } from '@tornotron/echno-core/employee/hooks';
import { LeaveStatus } from '@tornotron/echno-core/leave/types';
import { FileText, Clock, Calendar, AlertCircle, Plus } from 'lucide-react';
import { routes } from '@/nav';

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function RequestsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { canApprove } = useLeaveRole();
  const { allowed: canViewAllRequests } = useCan(LEAVE_ORG_ACCESS);
  // The encashment queue reads every employee's requests and its buttons
  // adjust balances, so it needs both grants.
  const { allowed: canAdjustBalances } = useCan(LEAVE_ADJUST_BALANCES_ACCESS);
  const showEncashments = canViewAllRequests && canAdjustBalances;
  const { data: employee, isLoading: employeeLoading } =
    useCurrentUserEmployee();
  const employeeId = employee?.id || 0;
  const { data: pendingCount } = usePendingApprovalsCount(employeeId);

  // The job title is not the whole story. Approvers are found by walking the
  // employee hierarchy, so a supervisor or foreman can be holding real
  // decisions without ever landing in the manager cohort. The count comes from
  // the caller's own queue, so a non-zero one is the server saying so.
  const showApprovals = shouldOfferApprovalQueue({
    hasApproverRole: canApprove,
    pendingApprovalsCount: pendingCount,
  });

  // Through the service with core's key: core's hook cannot wait, and the
  // endpoint refuses anyone without LEAVE_ORG_ACCESS.
  const { data: orgRequests } = useQuery({
    queryKey: leaveKeys.organizationRequests(),
    queryFn: () => leaveService.getOrganizationRequests(),
    enabled: canViewAllRequests,
  });
  const { data: myRequests } = useEmployeeRequests(employeeId);

  // The `?? []` fallbacks build a new array on every render while either query
  // is still loading, so the choice has to happen inside the memo. Depending on
  // the chosen array directly gave the memo a dependency that never compared
  // equal, and it recomputed every render.
  const stats = useMemo(() => {
    const statsRequests = canViewAllRequests
      ? (orgRequests ?? [])
      : (myRequests ?? []);
    return {
      total: statsRequests.length,
      pending: statsRequests.filter(
        (r) => r.status === LeaveStatus.PENDING_APPROVAL
      ).length,
      approved: statsRequests.filter((r) => r.status === LeaveStatus.APPROVED)
        .length,
      rejected: statsRequests.filter((r) => r.status === LeaveStatus.REJECTED)
        .length,
    };
  }, [canViewAllRequests, orgRequests, myRequests]);

  const tab = searchParams.get('tab') ?? 'my';

  const handleTabChange = useCallback(
    (value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      params.set('tab', value);
      router.replace(`?${params.toString()}`, { scroll: false });
    },
    [router, searchParams]
  );

  return (
    <OrgGuard
      isLoading={employeeLoading}
      error={null}
      organizationId={employee?.organizationId}
    >
      <div className="space-y-4 sm:space-y-6">
        <PageHeader
          title="Leave Requests"
          description="Manage and review leave requests"
          actions={
            <Button
              onClick={() => router.push(routes.attendance.myLeaves.apply)}
            >
              <Plus className="mr-2 h-4 w-4" />
              New Request
            </Button>
          }
        />

        <StatTileGrid>
          <StatTile
            label="Total"
            value={stats.total}
            icon={FileText}
            tone="blue"
          />
          <StatTile
            label="Pending"
            value={stats.pending}
            icon={Clock}
            tone="amber"
          />
          <StatTile
            label="Approved"
            value={stats.approved}
            icon={Calendar}
            tone="green"
          />
          <StatTile
            label="Rejected"
            value={stats.rejected}
            icon={AlertCircle}
            tone="red"
          />
        </StatTileGrid>

        <Tabs value={tab} onValueChange={handleTabChange}>
          <TabsList className="w-full">
            <TabsTrigger value="my">My Leave Requests</TabsTrigger>
            {showApprovals && (
              <TabsTrigger value="approvals" className="gap-2">
                Approvals
                {(pendingCount ?? 0) > 0 && (
                  <Badge variant="destructive" className="h-5 px-1.5 text-xs">
                    {pendingCount}
                  </Badge>
                )}
              </TabsTrigger>
            )}
            {canViewAllRequests && (
              <TabsTrigger value="all">All Requests</TabsTrigger>
            )}
            {showEncashments && (
              <TabsTrigger value="encashment">Encashment</TabsTrigger>
            )}
          </TabsList>

          <TabsContent value="my" className="mt-4">
            <MyRequestsTab employeeId={employeeId} />
          </TabsContent>

          {showApprovals && (
            <TabsContent value="approvals" className="mt-4">
              <ApprovalsTab employeeId={employeeId} />
            </TabsContent>
          )}

          {canViewAllRequests && (
            <TabsContent value="all" className="mt-4">
              <AllRequestsTab />
            </TabsContent>
          )}

          {showEncashments && (
            <TabsContent value="encashment" className="mt-4">
              <EncashmentQueue />
            </TabsContent>
          )}
        </Tabs>
      </div>
    </OrgGuard>
  );
}
