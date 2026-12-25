'use client';

import { use } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/shadcn/button';
import { Card, CardContent } from '@/components/shadcn/card';
import { PageHeader } from '@/components/common';
import {
  CheckCircle,
  AlertTriangle,
  Download,
  History,
  Clock,
  Coffee,
} from 'lucide-react';
import {
  useAttendanceById,
  useApproveAttendance,
} from '@tornotron/echno-core/attendance/hooks';
import { useCurrentUserEmployee } from '@tornotron/echno-core/employee/hooks';
import { useAttendanceRole } from '@/hooks/attendance';
import { canDecideAttendanceApproval } from '@/features/attendance/lib/approval-gate';
import { MovementManagement } from '@/features/attendance/components/movement-management';
import {
  AttendanceEmployeeInfoCard,
  AttendanceClockEventsCard,
  AttendanceRegularizationCard,
  AttendanceShiftCard,
  AttendanceDailyMovementsCard,
  AttendanceApprovalInfoCard,
  AttendanceGeofenceExceptionCard,
  AttendanceMetadataCard,
} from '@/features/attendance/components';
import {
  DetailFieldGrid,
  DetailSummary,
} from '@/components/shared/detail-summary';
import { StatTile, StatTileGrid } from '@/components/shared/stat-tiles';
import { Badge } from '@/components/shadcn/badge';
import {
  getAttendanceStatusColor,
  getAttendanceStatusLabel,
} from '@tornotron/echno-core/attendance/types';
import { toast } from '@/lib/styles/toast-styles';
import { attendanceCsvRows } from '@/features/attendance/lib/attendance-export';
import { downloadCsv } from '@/lib/utils/csv-utils';
import { format } from 'date-fns';

const statusColorMap: Record<string, string> = {
  green: 'border-green-500 text-green-700 dark:text-green-400',
  red: 'border-red-500 text-red-700 dark:text-red-400',
  orange: 'border-orange-500 text-orange-700 dark:text-orange-400',
  yellow: 'border-yellow-500 text-yellow-700 dark:text-yellow-400',
  teal: 'border-teal-500 text-teal-700 dark:text-teal-400',
  amber: 'border-amber-500 text-amber-700 dark:text-amber-400',
};

const approvalBadgeVariants: Record<
  string,
  'default' | 'destructive' | 'outline'
> = {
  approved: 'default',
  rejected: 'destructive',
  pending: 'outline',
};

function hoursAndMinutes(minutes: number): string {
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function AttendanceDetailPage({ params }: PageProps) {
  const { id } = use(params);
  const attendanceId = Number.parseInt(id);

  const router = useRouter();
  const {
    data: attendance,
    isLoading,
    error,
  } = useAttendanceById(attendanceId);
  const { canApprove, canViewTeamAttendance } = useAttendanceRole();
  const { data: viewer } = useCurrentUserEmployee();
  const approveMutation = useApproveAttendance();

  // Whether the Approve and Reject buttons belong on this record, for this
  // viewer. `canApprove` is the job-title cohort and stays one of the two
  // inputs; the record's own `geofenceApproverId` is the other, and it is what
  // lets a reporting manager holding no management role decide the day the
  // backend routed to them by name.
  const mayDecide =
    !!attendance &&
    canDecideAttendanceApproval(attendance, {
      employeeId: viewer?.id,
      managesRecords: canApprove,
    });

  if (isLoading) {
    return (
      <div className="space-y-4 sm:space-y-6">
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-zinc-600 dark:text-zinc-400">
              Loading attendance record…
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error || !attendance) {
    return (
      <div className="space-y-4 sm:space-y-6">
        <Card>
          <CardContent className="py-12 text-center">
            <AlertTriangle className="mx-auto mb-4 h-12 w-12 text-zinc-400" />
            <h3 className="mb-2 text-lg font-medium text-zinc-900 dark:text-zinc-100">
              Attendance record not found
            </h3>
            <p className="text-zinc-600 dark:text-zinc-400">
              The attendance record you&apos;re looking for doesn&apos;t exist.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  function handleApprove() {
    approveMutation.mutate(
      { id: attendance!.id, approvalStatus: 'APPROVED' },
      {
        onSuccess: () => toast.success('Attendance approved'),
        onError: () => toast.error('Failed to approve attendance'),
      }
    );
  }

  function handleReject() {
    approveMutation.mutate(
      { id: attendance!.id, approvalStatus: 'REJECTED' },
      {
        onSuccess: () => toast.success('Attendance rejected'),
        onError: () => toast.error('Failed to reject attendance'),
      }
    );
  }

  const { workDuration } = attendance;
  const clockEventCount = [
    attendance.morningClockIn,
    attendance.lunchBreakStart,
    attendance.lunchBreakEnd,
    attendance.eveningClockOut,
  ].filter(Boolean).length;

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title="Attendance Details"
        description={format(attendance.date, 'EEEE, MMMM d, yyyy')}
        badge={
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant="outline"
              className={
                statusColorMap[getAttendanceStatusColor(attendance.status)] ||
                'border-zinc-500 text-zinc-700 dark:text-zinc-400'
              }
            >
              {getAttendanceStatusLabel(attendance.status)}
            </Badge>
            <Badge
              variant={
                approvalBadgeVariants[attendance.approvalStatus] || 'outline'
              }
            >
              Approval:{' '}
              {attendance.approvalStatus.charAt(0).toUpperCase() +
                attendance.approvalStatus.slice(1)}
            </Badge>
          </div>
        }
        actions={
          <>
            {canViewTeamAttendance && (
              <Button
                variant="outline"
                onClick={() =>
                  router.push(
                    `/users/dashboard/attendance/history?tab=team&search=${encodeURIComponent(attendance.employeeName)}`
                  )
                }
              >
                <History className="mr-2 h-4 w-4" />
                Employee History
              </Button>
            )}
            {mayDecide && (
              <>
                <Button
                  variant="outline"
                  className="border-red-500 text-red-600 hover:bg-red-50"
                  onClick={handleReject}
                  disabled={approveMutation.isPending}
                >
                  Reject
                </Button>
                <Button
                  className="bg-green-600 hover:bg-green-700"
                  onClick={handleApprove}
                  disabled={approveMutation.isPending}
                >
                  <CheckCircle className="mr-2 h-4 w-4" />
                  Approve
                </Button>
              </>
            )}
            <Button
              variant="outline"
              onClick={() =>
                downloadCsv(
                  `attendance-${attendance.employeeId}-${format(attendance.date, 'yyyy-MM-dd')}.csv`,
                  attendanceCsvRows(attendance)
                )
              }
            >
              <Download className="mr-2 h-4 w-4" />
              Export
            </Button>
          </>
        }
      />

      <DetailSummary
        title="Attendance record"
        data-testid="attendance-details"
        facts={[
          { label: 'Employee', value: attendance.employeeName },
          { label: 'Project', value: attendance.projectName },
          { label: 'Shift', value: attendance.shiftTiming.shiftName },
          { label: 'Approved by', value: attendance.approvedBy },
        ]}
      >
        <DetailFieldGrid>
          <AttendanceEmployeeInfoCard attendance={attendance} />
          <AttendanceShiftCard attendance={attendance} />
          <AttendanceApprovalInfoCard attendance={attendance} />
          <AttendanceMetadataCard attendance={attendance} />
        </DetailFieldGrid>
      </DetailSummary>

      <StatTileGrid>
        <StatTile
          label="Total Hours"
          icon={Clock}
          value={`${workDuration.hours}h ${workDuration.minutes}m`}
          hint={
            <span className="whitespace-normal">
              Morning {hoursAndMinutes(workDuration.morningSession)} · Afternoon{' '}
              {hoursAndMinutes(workDuration.afternoonSession)}
            </span>
          }
        />
        <StatTile
          label="Break Time"
          icon={Coffee}
          value={hoursAndMinutes(workDuration.breakDuration)}
        />
        <StatTile
          label="Overtime"
          tone={attendance.isOvertime ? 'blue' : 'neutral'}
          value={
            attendance.isOvertime
              ? `+${hoursAndMinutes(workDuration.overtimeMinutes)}`
              : 'No'
          }
          hint={attendance.isOvertime ? 'beyond standard hours' : undefined}
        />
        <StatTile
          label="Late Arrival"
          tone={attendance.isLateArrival ? 'amber' : 'green'}
          value={attendance.isLateArrival ? 'Yes' : 'No'}
        />
        <StatTile
          label="Early Checkout"
          tone={attendance.isEarlyCheckout ? 'amber' : 'green'}
          value={attendance.isEarlyCheckout ? 'Yes' : 'No'}
        />
        <StatTile
          label="Clock Events"
          value={clockEventCount}
          onClick={() =>
            document
              .querySelector('#attendance-clock-events')
              ?.scrollIntoView({ behavior: 'smooth' })
          }
        />
      </StatTileGrid>

      {/* What the approve and reject buttons in the header are deciding on. */}
      <AttendanceGeofenceExceptionCard attendance={attendance} />
      <AttendanceRegularizationCard attendance={attendance} />
      <div id="attendance-clock-events">
        <AttendanceClockEventsCard attendance={attendance} />
      </div>
      <MovementManagement
        attendanceId={attendance.id}
        employeeId={attendance.employeeId}
        canLog
      />
      <AttendanceDailyMovementsCard attendance={attendance} />
      {attendance.remarks && (
        <Card>
          <CardContent className="pt-6">
            <p className="mb-1 text-sm font-medium text-zinc-600 dark:text-zinc-400">
              Additional Remarks
            </p>
            <p className="text-zinc-700 dark:text-zinc-300">
              {attendance.remarks}
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
