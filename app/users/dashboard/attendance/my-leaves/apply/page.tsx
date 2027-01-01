'use client';

import { useSearchParams } from 'next/navigation';
import {
  useLeavePoliciesByEmployee,
  useEmployeeRequests,
} from '@tornotron/echno-core/leave/hooks';
import { useEmployeeBalanceSummary } from '@tornotron/echno-core/leave/hooks';
import { useCurrentUserEmployee } from '@tornotron/echno-core/employee/hooks';
import { OrgGuard } from '@/components/common';
import { LeaveApplyForm } from '@/features/leave/components/leave-apply-form';
import { ErrorState } from '@/components/common';
import { Card } from '@/components/shadcn/card';

export default function NewLeaveRequestPage() {
  const searchParams = useSearchParams();
  const editRequestId = searchParams.get('edit');
  // A day picked on the regularization calendar, carried in as ?date=YYYY-MM-DD.
  const dateParam = searchParams.get('date');
  const initialDate =
    dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam) ? dateParam : null;
  const isEditMode = !!editRequestId;

  const { data: employee, isLoading: employeeLoading } =
    useCurrentUserEmployee();
  const employeeId = employee?.id;

  const { data: policies, isLoading: policiesLoading } =
    useLeavePoliciesByEmployee(employeeId || 0);
  const { data: balanceSummary } = useEmployeeBalanceSummary(employeeId || 0);
  const { data: employeeRequests, isLoading: requestsLoading } =
    useEmployeeRequests(employeeId || 0);

  const existingRequest = isEditMode
    ? employeeRequests?.find((r) => r.id === Number.parseInt(editRequestId!))
    : undefined;

  const requestLoading = isEditMode && (requestsLoading || !employeeId);

  return (
    <OrgGuard
      isLoading={
        employeeLoading || policiesLoading || (isEditMode && requestLoading)
      }
      error={null}
      organizationId={employee?.organizationId}
      skeleton="form"
    >
      {isEditMode && !existingRequest ? (
        <Card className="py-0">
          <ErrorState
            title="Leave request not found"
            description="It may have been withdrawn or removed."
          />
        </Card>
      ) : (
        <LeaveApplyForm
          employeeId={employeeId!}
          policies={policies || []}
          balanceSummary={balanceSummary}
          existingRequest={existingRequest}
          isEditMode={isEditMode}
          editRequestId={editRequestId}
          initialDate={initialDate}
        />
      )}
    </OrgGuard>
  );
}
