import { Badge } from '@/components/shadcn/badge';
import { PhoneDisplay } from '@/components/shadcn/phone-input';
import { Button } from '@/components/shadcn/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/shadcn/card';
import {
  DetailField,
  DetailFieldGrid,
  DetailSummary,
} from '@/components/shared/detail-summary';
import { StatTile, StatTileGrid } from '@/components/shared/stat-tiles';
import {
  Mail,
  Phone,
  MapPin,
  Calendar,
  User,
  Building,
  Briefcase,
  IdCard,
  IndianRupee,
  Clock,
  Users,
  Award,
  FileText,
  Download,
  UserPlus,
  ArrowRightLeft,
  Shield,
  Wrench,
  CalendarDays,
} from 'lucide-react';
import { formatRupees } from '@/lib/utils/currency';
import { format } from 'date-fns';
import { getDepartmentLabel } from '@tornotron/echno-core/employee/types';
import type {
  Employee,
  EmployeeAccessRole,
} from '@tornotron/echno-core/employee/types';
import type { Project } from '@tornotron/echno-core/project/types';
import { CurrentProjectsCard } from './current-projects-card';
import Link from 'next/link';
import { employeeFilterHref } from '@/hooks/use-employee-filter';
import { routes } from '@/nav';
import { GatedLink } from '@/components/common/can';
import { EMPLOYEE_LIST_ACCESS } from '@/nav/access/roles';

interface EmployeeOverviewTabProps {
  employee: Employee;
  employeeProjects: Project[] | undefined;
  projectsLoading: boolean;
  /**
   * Every role the person holds, as the Roles & Permissions screen names
   * them, including roles the organisation made and roles held on one project.
   */
  roles: EmployeeAccessRole[];
  /**
   * Where this person's roles are changed: the organisation's Roles &
   * Permissions screen, opened on them. Absent when the viewer may not open
   * that screen, and then the roles are shown read-only.
   */
  manageRolesHref?: string;
  onAssignManager: () => void;
}

function scrollToSection(id: string) {
  document.querySelector(`#${id}`)?.scrollIntoView({ behavior: 'smooth' });
}

export function EmployeeOverviewTab({
  employee,
  employeeProjects,
  projectsLoading,
  roles,
  manageRolesHref,
  onAssignManager,
}: EmployeeOverviewTabProps) {
  return (
    <div className="space-y-4 sm:space-y-6">
      <DetailSummary
        title="Employee details"
        data-testid="employee-details"
        facts={[
          { label: 'ID', value: employee.employeeId },
          { label: 'Email', value: employee.email },
          {
            label: 'Joined',
            value: employee.joiningDate
              ? format(employee.joiningDate, 'MMM d, yyyy')
              : undefined,
          },
          { label: 'Manager', value: employee.managerName },
        ]}
      >
        <DetailFieldGrid>
          <DetailField label="Employee ID" icon={IdCard}>
            {employee.employeeId}
          </DetailField>
          <DetailField label="Full Name" icon={User}>
            {employee.name}
          </DetailField>
          {employee.gender && (
            <DetailField label="Gender" icon={User}>
              {employee.gender}
            </DetailField>
          )}
          {employee.dateOfBirth && (
            <DetailField label="Date of Birth" icon={CalendarDays}>
              {format(employee.dateOfBirth, 'MMMM d, yyyy')}
            </DetailField>
          )}
          {employee.joiningDate && (
            <DetailField label="Joining Date" icon={Calendar}>
              {format(employee.joiningDate, 'MMMM d, yyyy')}
            </DetailField>
          )}
          <DetailField label="Designation" icon={Briefcase}>
            {employee.designation}
          </DetailField>
          {employee.department && (
            <DetailField label="Department" icon={Building}>
              {getDepartmentLabel(employee.department)}
            </DetailField>
          )}
          {employee.shiftTiming && (
            <DetailField label="Shift Timing" icon={Clock}>
              {employee.shiftTiming.shiftName} ({employee.shiftTiming.startTime}{' '}
              - {employee.shiftTiming.endTime})
            </DetailField>
          )}
          {employee.salary ? (
            <DetailField label="Salary" icon={IndianRupee}>
              {formatRupees(employee.salary)}
            </DetailField>
          ) : null}
          <DetailField label="Email" icon={Mail}>
            {employee.email}
          </DetailField>
          <DetailField label="Phone" icon={Phone}>
            <PhoneDisplay value={employee.phone} asLink />
          </DetailField>
          <DetailField label="Address" icon={MapPin}>
            {employee.address}
          </DetailField>
          {employee.createdAt && (
            <DetailField label="Created" icon={Clock}>
              {format(employee.createdAt, 'MMM d, yyyy')}
            </DetailField>
          )}
          {employee.updatedAt && (
            <DetailField label="Updated" icon={Clock}>
              {format(employee.updatedAt, 'MMM d, yyyy')}
            </DetailField>
          )}
        </DetailFieldGrid>
      </DetailSummary>

      <StatTileGrid className="xl:grid-cols-4">
        <StatTile
          label="Projects"
          icon={Briefcase}
          value={projectsLoading ? '…' : (employeeProjects?.length ?? 0)}
          onClick={() => scrollToSection('employee-projects')}
        />
        <StatTile
          label="Roles"
          icon={Shield}
          value={roles.length}
          onClick={() => scrollToSection('employee-roles')}
        />
        <StatTile
          label="Skills"
          icon={Wrench}
          value={employee.skills?.length ?? 0}
        />
        <StatTile
          label="Certifications"
          icon={Award}
          value={employee.certifications?.length ?? 0}
        />
      </StatTileGrid>

      <div className="grid grid-cols-1 items-start gap-4 sm:gap-6 md:grid-cols-2 xl:grid-cols-3">
        {/* Reporting Manager */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Reporting Manager</CardTitle>
                <CardDescription>Direct reporting structure</CardDescription>
              </div>
              <Button variant="outline" size="sm" onClick={onAssignManager}>
                {employee.managerName ? (
                  <>
                    <ArrowRightLeft className="mr-1.5 h-3.5 w-3.5" />
                    Change
                  </>
                ) : (
                  <>
                    <UserPlus className="mr-1.5 h-3.5 w-3.5" />
                    Assign
                  </>
                )}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex items-center space-x-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-100 dark:bg-indigo-900/20">
                <Users className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
              </div>
              {employee.managerName ? (
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-zinc-900 dark:text-zinc-100">
                    {/*
                    Opens the directory narrowed to this manager's direct
                    reports. The directory reads the filter off the URL and
                    fetches the subordinates whole, so the reader sees the
                    complete set rather than one page of it.
                  */}
                    {employee.managerId == null ? (
                      employee.managerName
                    ) : (
                      <GatedLink
                        config={EMPLOYEE_LIST_ACCESS}
                        href={employeeFilterHref(
                          routes.workforce.employees.employeeManagement.href,
                          employee.managerId,
                          'manager'
                        )}
                        className="hover:underline"
                      >
                        {employee.managerName}
                      </GatedLink>
                    )}
                  </p>
                </div>
              ) : (
                <p className="text-sm text-zinc-400 italic dark:text-zinc-500">
                  No manager assigned
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Current Projects */}
        <div id="employee-projects">
          <CurrentProjectsCard
            employeeProjects={employeeProjects}
            projectsLoading={projectsLoading}
          />
        </div>

        {/* Roles */}
        <Card id="employee-roles">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Roles</CardTitle>
                <CardDescription>
                  Organization roles &amp; permissions
                </CardDescription>
              </div>
              {manageRolesHref && (
                <Button asChild variant="outline" size="sm">
                  <Link href={manageRolesHref}>
                    <Shield className="mr-1.5 h-3.5 w-3.5" />
                    Manage roles
                  </Link>
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {roles.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {roles.map((role) => (
                  <Badge
                    key={`${role.roleId}:${role.projectId ?? 'organization'}`}
                    variant="outline"
                    className="flex items-center gap-1.5"
                  >
                    <Shield className="h-3 w-3" />
                    {role.projectName
                      ? `${role.name} · ${role.projectName}`
                      : role.name}
                  </Badge>
                ))}
              </div>
            ) : (
              <p className="text-sm text-zinc-400 italic dark:text-zinc-500">
                No roles assigned
              </p>
            )}
          </CardContent>
        </Card>

        {/* Skills */}
        {employee.skills && employee.skills.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Skills</CardTitle>
              <CardDescription>Professional skills</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {employee.skills.map((skill, index) => (
                  <Badge
                    key={index}
                    variant="secondary"
                    className="flex items-center gap-1.5"
                  >
                    <Wrench className="h-3 w-3" />
                    {skill}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Certifications */}
        {employee.certifications && employee.certifications.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Certifications</CardTitle>
              <CardDescription>Professional certifications</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {employee.certifications.map((cert, index) => (
                  <div
                    key={index}
                    className="flex items-center space-x-2 rounded-lg bg-zinc-50 p-2 dark:bg-zinc-800/50"
                  >
                    <Award className="h-4 w-4 text-yellow-600 dark:text-yellow-400" />
                    <span className="text-sm text-zinc-700 dark:text-zinc-300">
                      {cert}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* CV/Resume */}
        {employee.cv?.file && (
          <Card>
            <CardHeader>
              <CardTitle>CV / Resume</CardTitle>
              <CardDescription>Uploaded resume document</CardDescription>
            </CardHeader>
            <CardContent>
              <a
                href={employee.cv.file}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center space-x-3 rounded-lg border border-zinc-200 p-3 transition-colors hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-800/50"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-red-100 dark:bg-red-900/20">
                  <FileText className="h-5 w-5 text-red-600 dark:text-red-400" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
                    {employee.cv.fileName || 'Resume'}
                  </p>
                  {employee.cv.fileSize > 0 && (
                    <p className="text-xs text-zinc-500">
                      {(employee.cv.fileSize / 1024).toFixed(1)} KB
                    </p>
                  )}
                </div>
                <Download className="h-4 w-4 shrink-0 text-zinc-400" />
              </a>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
