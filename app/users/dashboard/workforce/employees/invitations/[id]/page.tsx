'use client';

import { useParams } from 'next/navigation';
import { format } from 'date-fns';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/shadcn/card';
import { PageHeader } from '@/components/common/page-header';
import {
  AtSign,
  Briefcase,
  Building2,
  Loader2,
  User,
  type LucideIcon,
} from 'lucide-react';
import {
  DetailField,
  DetailFieldGrid,
  DetailSummary,
} from '@/components/shared/detail-summary';
import { useMemberInvitation } from '@tornotron/echno-core/member-invitations/hooks';
import { useManagerName } from '@tornotron/echno-core/employee/hooks';
import { useShifts } from '@tornotron/echno-core/shift-timing/hooks';
import {
  InvitationActions,
  InvitationErrorState,
  InvitationStatusBadge,
} from '@/features/invitation';
import { STAGE_EXPLANATION } from '@/features/invitation/lib/invitation-stage';
import { useInvitationNames } from '@/features/invitation/lib/use-invitation-names';
import Link from 'next/link';
import { routes } from '@/nav';
import { employeeFilterHref } from '@/hooks/use-employee-filter';
import { AccessGate } from '@/components/common/access-gate';
import { INVITATION_ACCESS } from '@/nav/access/roles';

const when = (date?: Date) =>
  date ? format(date, "MMM dd, yyyy 'at' h:mm a") : undefined;

// A detail field that is left out altogether when there is nothing to show.
function Fact({
  label,
  value,
  icon,
}: {
  label: string;
  value?: React.ReactNode;
  icon?: LucideIcon;
}) {
  if (value === undefined || value === null || value === '') return null;
  return (
    <DetailField label={label} icon={icon}>
      {value}
    </DetailField>
  );
}

function InvitationPageContent() {
  const params = useParams();
  const id = params.id as string;
  const { data: invitation, isLoading, error } = useMemberInvitation(id);
  const names = useInvitationNames();

  const managerName = useManagerName(invitation?.employee.managerId);

  const { data: shifts = [] } = useShifts();
  const shiftTimingId = invitation?.employee.shiftTimingId;
  const assignedShift =
    shiftTimingId == null
      ? undefined
      : shifts.find((shift) => shift.id === shiftTimingId);
  const shiftTimingLabel = assignedShift
    ? `${assignedShift.shiftName} (${assignedShift.startTime} - ${assignedShift.endTime})`
    : undefined;

  if (isLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-500" />
      </div>
    );
  }

  if (error || !invitation) {
    return <InvitationErrorState />;
  }

  const { employee } = invitation;

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title="Invitation Details"
        badge={<InvitationStatusBadge status={invitation.status} />}
        description={invitation.email}
      />

      <DetailSummary
        title="Employment details"
        data-testid="invitation-details"
        facts={[
          { label: 'Employee ID', value: employee.employeeId },
          { label: 'Designation', value: employee.designation },
          { label: 'Invited', value: when(invitation.createdAt) },
          { label: 'Expires', value: when(invitation.expiresAt) },
        ]}
      >
        <DetailFieldGrid>
          <Fact label="Employee ID" value={employee.employeeId} />
          <Fact label="Designation" value={employee.designation} />
          <Fact label="Department" value={employee.department} />
          <Fact
            label="Joining Date"
            value={
              employee.joiningDate
                ? format(employee.joiningDate, 'MMM dd, yyyy')
                : undefined
            }
          />
          <Fact
            label="Salary"
            value={
              employee.salary
                ? `₹${employee.salary.toLocaleString()}`
                : undefined
            }
          />
          <Fact label="Shift Timing" value={shiftTimingLabel} />
          <Fact
            label="Reporting Manager"
            value={
              managerName && invitation.employee.managerId ? (
                /*
                  An employee id: managerId points into the employee
                  directory, which is how useManagerName resolves the
                  name beside it.
                */
                <Link
                  href={employeeFilterHref(
                    routes.workforce.employees.invitations.href,
                    invitation.employee.managerId,
                    'manager'
                  )}
                  className="hover:underline"
                >
                  {managerName}
                </Link>
              ) : (
                managerName || undefined
              )
            }
          />
          {/* From the person's account when they accepted. */}
          {invitation.status === 'ACCEPTED' && (
            <>
              <Fact label="Name" value={employee.employeeName} icon={User} />
              <Fact label="Email" value={employee.email} icon={AtSign} />
            </>
          )}
          <Fact label="Invited" value={when(invitation.createdAt)} />
          <Fact
            label="Link sent"
            value={
              when(invitation.sentAt) ??
              (invitation.status === 'PENDING'
                ? 'Waiting to be sent'
                : undefined)
            }
          />
          <Fact label="Expires" value={when(invitation.expiresAt)} />
          <Fact label="Accepted" value={when(invitation.acceptedAt)} />
          <Fact label="Revoked" value={when(invitation.revokedAt)} />
        </DetailFieldGrid>
      </DetailSummary>

      <div className="grid grid-cols-1 items-start gap-4 sm:gap-6 lg:grid-cols-3">
        {/* Where the invitation stands, and what can be done about it. */}
        <Card>
          <CardHeader>
            <CardTitle>State</CardTitle>
            <CardDescription data-testid="invitation-stage-explanation">
              {STAGE_EXPLANATION[invitation.status]}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <InvitationActions invitation={invitation} layout="panel" />
            <div className="flex items-start gap-3">
              <Building2 className="mt-0.5 h-5 w-5 shrink-0 text-zinc-500" />
              <p className="text-muted-foreground text-sm">
                Only {invitation.email} can accept this invitation. Someone who
                accepts with a different address is not added.
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Roles</CardTitle>
            <CardDescription>
              What the person holds once they accept, on top of what every
              employee holds.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {invitation.roles.length === 0 ? (
              <p className="text-muted-foreground text-sm">
                No role. The person holds only what every employee holds.
              </p>
            ) : (
              <ul className="space-y-2">
                {invitation.roles.map((role) => (
                  <li
                    key={`${role.roleId}-${role.projectId ?? 'org'}`}
                    className="flex items-center gap-3"
                  >
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-100 dark:bg-indigo-500/15">
                      <Briefcase className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                    </div>
                    <span className="text-zinc-900 dark:text-zinc-100">
                      {names.describe(role)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function InvitationPage() {
  return (
    <AccessGate
      config={INVITATION_ACCESS}
      subject="view invitations"
      allowed="roles your organization has given this permission"
      backHref={routes.href}
      backLabel="Back to Home"
    >
      <InvitationPageContent />
    </AccessGate>
  );
}
