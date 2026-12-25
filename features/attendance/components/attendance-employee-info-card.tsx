'use client';

import Link from 'next/link';
import { User, Building } from 'lucide-react';
import { routes } from '@/nav';
import { employeeFilterHref } from '@/hooks/use-employee-filter';
import { DetailField } from '@/components/shared/detail-summary';
import type { Attendance } from '@tornotron/echno-core/attendance/types';

interface Props {
  attendance: Attendance;
}

/** Who the record is for, as fields of the page's details strip. */
export function AttendanceEmployeeInfoCard({ attendance }: Props) {
  return (
    <>
      <DetailField label="Employee" icon={User}>
        {/*
          An employee id: `Attendance.employeeId` names the employee the
          record belongs to, not a session user. The team history is the
          destination rather than the attendance list, because that list
          is server-paged on one project and one date, so it cannot
          answer "every day this person worked".
        */}
        <Link
          href={employeeFilterHref(
            `${routes.attendance.history}?tab=team`,
            attendance.employeeId,
            'employee'
          )}
          className="hover:underline"
        >
          {attendance.employeeName}
        </Link>
        <div className="text-sm font-normal text-zinc-500">
          {attendance.employeeId}
        </div>
      </DetailField>
      <DetailField label="Project" icon={Building}>
        {attendance.projectName}
        <div className="text-sm font-normal text-zinc-500">
          ID: {attendance.projectId}
        </div>
      </DetailField>
    </>
  );
}
