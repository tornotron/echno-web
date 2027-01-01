'use client';

import { format } from 'date-fns';
import { Search } from 'lucide-react';
import type { Project } from '@tornotron/echno-core/project/types';
import { AttendanceStatus } from '@tornotron/echno-core/attendance/types';
import { FilterBar, FilterField } from '@/components/common';
import { Input } from '@/components/shadcn/input';
import { DatePicker } from '@/components/shadcn/date-picker';
import { fromIsoDate } from '@/lib/utils/picker-utils';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/shadcn/select';
import type {
  ApprovalDecisionFilter,
  GeofenceHoldFilter,
} from '@/features/attendance/lib/attendance-list-filters';

interface Props {
  /** Free-text search on employee name or employee id. */
  searchQuery: string;
  onSearchQueryChange: (value: string) => void;
  /** Selected {@link AttendanceStatus} value, or `'all'`. */
  statusFilter: string;
  onStatusFilterChange: (value: string) => void;
  /** Whether to narrow to the days held for a geofence decision. */
  geofenceHoldFilter: GeofenceHoldFilter;
  onGeofenceHoldFilterChange: (value: GeofenceHoldFilter) => void;
  /** Whether to narrow to a point in the approval workflow. */
  decisionFilter: ApprovalDecisionFilter;
  onDecisionFilterChange: (value: ApprovalDecisionFilter) => void;
  /** Selected project id as a string, or `'all'`. */
  projectFilter: string;
  onProjectFilterChange: (value: string) => void;
  /** The projects the viewer may pick from. */
  projects: Project[];
  /** The day being listed. */
  selectedDate: Date;
  onSelectedDateChange: (value: Date) => void;
  /** Rows per page, as the pager holds it. */
  itemsPerPage: number;
  onItemsPerPageChange: (value: number) => void;
  /** Offered while a filter narrows the list. */
  onClear?: () => void;
}

/**
 * The filter bar above the project attendance list.
 *
 * Seven controls that between them describe one question to the server: which
 * employees, on which day, in which project, in which attendance and approval
 * state, and how many rows at a time. They are kept in one component because
 * they are one bar; splitting off the newer geofence and decision controls
 * would leave a single row of controls living in two files.
 *
 * Presentational on purpose. The values live on the page, because the same
 * values also drive the list below and the request built by
 * {@link attendanceListParamsFrom}; this component reads them and reports
 * changes back. Which changes reset the pager is therefore the page's
 * decision, not this component's, and the date control deliberately does not
 * reset it.
 */
export function AttendanceFilterBar({
  searchQuery,
  onSearchQueryChange,
  statusFilter,
  onStatusFilterChange,
  geofenceHoldFilter,
  onGeofenceHoldFilterChange,
  decisionFilter,
  onDecisionFilterChange,
  projectFilter,
  onProjectFilterChange,
  projects,
  selectedDate,
  onSelectedDateChange,
  itemsPerPage,
  onItemsPerPageChange,
  onClear,
}: Props) {
  return (
    <FilterBar label="Attendance filters" onClear={onClear}>
      <FilterField
        label="Project"
        htmlFor="attendance-project"
        className="sm:w-56"
      >
        <Select
          value={projectFilter === 'all' ? '' : projectFilter}
          onValueChange={onProjectFilterChange}
        >
          <SelectTrigger id="attendance-project" className="w-full">
            <SelectValue placeholder="Choose a project" />
          </SelectTrigger>
          <SelectContent>
            {projects.map((project) => (
              <SelectItem key={project.id} value={project.id.toString()}>
                {project.projectName}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FilterField>
      <FilterField label="Date" htmlFor="attendance-date">
        <DatePicker
          id="attendance-date"
          aria-label="Date"
          value={format(selectedDate, 'yyyy-MM-dd')}
          clearable={false}
          onChange={(next) => {
            const day = fromIsoDate(next);
            if (day) onSelectedDateChange(day);
          }}
          className="w-full"
        />
      </FilterField>
      <FilterField
        label="Employee"
        htmlFor="attendance-search"
        className="sm:w-64"
      >
        <div className="relative">
          <Search className="text-muted-foreground absolute top-1/2 left-3 z-10 size-4 -translate-y-1/2" />
          <Input
            id="attendance-search"
            value={searchQuery}
            onChange={(e) => onSearchQueryChange(e.target.value)}
            placeholder="Name or employee ID"
            aria-label="Search by name or employee ID"
            className="pl-9"
          />
        </div>
      </FilterField>
      <FilterField label="Status" htmlFor="attendance-status">
        <Select value={statusFilter} onValueChange={onStatusFilterChange}>
          <SelectTrigger id="attendance-status" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value={AttendanceStatus.present}>Present</SelectItem>
            <SelectItem value={AttendanceStatus.absent}>Absent</SelectItem>
            <SelectItem value={AttendanceStatus.late}>Late</SelectItem>
            <SelectItem value={AttendanceStatus.halfDay}>Half day</SelectItem>
            <SelectItem value={AttendanceStatus.overtime}>Overtime</SelectItem>
            <SelectItem value={AttendanceStatus.pendingRegularization}>
              Pending
            </SelectItem>
          </SelectContent>
        </Select>
      </FilterField>
      {/*
        The two geofence filters, deliberately two controls. `held` is the
        selective one; a pending decision is the state every record is
        created in, so it describes nearly the whole day. Kept apart so an
        approver can ask for the days that were held and have since been
        approved, which one combined control could not express.
      */}
      <FilterField label="Marked from" htmlFor="attendance-geofence">
        <Select
          value={geofenceHoldFilter}
          onValueChange={(value) =>
            onGeofenceHoldFilterChange(value as GeofenceHoldFilter)
          }
        >
          <SelectTrigger
            id="attendance-geofence"
            className="w-full"
            title="A day is marked away from site when the employee punched in or out from outside the project's site boundary and gave a reason for it."
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Anywhere</SelectItem>
            <SelectItem value="held">Away from site</SelectItem>
            <SelectItem value="withinBoundary">On site only</SelectItem>
          </SelectContent>
        </Select>
      </FilterField>
      <FilterField label="Decision" htmlFor="attendance-decision">
        <Select
          value={decisionFilter}
          onValueChange={(value) =>
            onDecisionFilterChange(value as ApprovalDecisionFilter)
          }
        >
          <SelectTrigger id="attendance-decision" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any decision</SelectItem>
            <SelectItem value="pending">Awaiting a decision</SelectItem>
            <SelectItem value="approved">Approved</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
          </SelectContent>
        </Select>
      </FilterField>
      <FilterField
        label="Rows per page"
        htmlFor="attendance-rows"
        className="sm:w-28"
      >
        <Select
          value={itemsPerPage.toString()}
          onValueChange={(v) => onItemsPerPageChange(Number(v))}
        >
          <SelectTrigger id="attendance-rows" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {[5, 10, 20, 50, 100].map((n) => (
              <SelectItem key={n} value={String(n)}>
                {n}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FilterField>
    </FilterBar>
  );
}
