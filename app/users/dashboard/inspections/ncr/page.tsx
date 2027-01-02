'use client';

import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarX2,
  CheckCircle2,
  ShieldAlert,
  Wrench,
} from 'lucide-react';
import { useEmployeeLookup } from '@tornotron/echno-core/employee/hooks';
import { useProjects } from '@tornotron/echno-core/project/hooks';
import {
  ActiveFilterChip,
  FilterBar,
  FilterField,
  PageHeader,
  Pagination,
} from '@/components/common';
import { Input } from '@/components/shadcn/input';
import { useDebounce } from '@/hooks/use-debounce';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/shadcn/select';
import {
  useInspectionStatsRows,
  useNcrPage,
  useNcrStats,
} from '@/hooks/inspection';
import { useEmployeeFilterFromParams } from '@/hooks/use-employee-filter';
import type { NcrListParams } from '@tornotron/echno-core/ncr/services';
import {
  DefectSeverity,
  NcrStatus,
  NcrType,
  ncrStatusLabels,
  ncrTypeLabels,
} from '@/types/inspection';
import { CreateNcrDialog } from '@/features/inspections/components/create-ncr-dialog';
import { InspectionStats } from '@/features/inspections/components/inspection-stats';
import { NcrTable } from '@/features/inspections/components/ncr-table';
import { AccessGate } from '@/components/common/access-gate';
import { NCR_READ_ACCESS } from '@/nav/access/roles';
import { routes } from '@/nav';

/** Sentinel for "no filter": Radix Select cannot hold an empty string value. */
const ALL = 'ALL';

/** Rows per page, as on the other Inspections lists. */
const PAGE_SIZE = 10;

function NcrPageContent() {
  const [projectId, setProjectId] = useState(ALL);
  const [inspectionId, setInspectionId] = useState(ALL);
  const [type, setType] = useState(ALL);
  const [status, setStatus] = useState(ALL);
  const [engineerChoice, setEngineerChoice] = useState(ALL);
  const [openOnly, setOpenOnly] = useState(false);
  const [searchText, setSearchText] = useState('');
  const search = useDebounce(searchText.trim(), 300);
  const [page, setPage] = useState(1);

  const { data: projects = [] } = useProjects();
  // List rows for the inspection dropdown, as many as one read serves. The
  // plain list call stopped at its default page of 20.
  const { data: inspectionRows } = useInspectionStatsRows();
  const inspections = useMemo(
    () => inspectionRows?.content ?? [],
    [inspectionRows?.content]
  );
  const { data: employees = [] } = useEmployeeLookup();

  // The inspection dropdown follows the project, so a chosen project offers
  // only its own inspections, and choosing a project drops an inspection that
  // belongs to another one.
  const inspectionChoices = useMemo(
    () =>
      projectId === ALL
        ? inspections
        : inspections.filter((i) => String(i.projectId) === projectId),
    [inspections, projectId]
  );
  const chooseProject = (value: string) => {
    setProjectId(value);
    if (
      value !== ALL &&
      inspectionId !== ALL &&
      !inspections.some(
        (i) => i.id === inspectionId && String(i.projectId) === value
      )
    ) {
      setInspectionId(ALL);
    }
  };

  /*
    A Site engineer name on an NCR detail links here as
    `?employeeId=<id>&role=site-engineer`. While that param is set it drives the
    Site Engineer control directly, rather than seeding a second copy of the
    filter, so the URL and the dropdown cannot disagree; picking anyone else
    drops the param and hands the choice back to the control. The control is
    also why the Site Engineer filter shows no ActiveFilterChip: unlike the list
    pages the chip was written for, the control already displays and clears that
    one in place. The three below have no control, so they do get a chip.
  */
  const { employeeId, role, chip, clear } = useEmployeeFilterFromParams({
    // No accessors: every one of these narrows on the server. Declaring them
    // is what tells the chip the list really was narrowed, and what keeps a
    // role this register does not send from producing one.
    roles: {
      // The dropdown displays and clears this one in place, so a chip would be
      // a second copy of the same filter.
      'site-engineer': { chip: false },
      raiser: {},
      verifier: {},
      closer: {},
    },
  });
  const linkedEngineerId = role === 'site-engineer' ? employeeId : null;

  /*
    The other three people on a report — who raised it, who verified the work
    and who closed it — have no control of their own, so their links feed the
    query directly and are shown on a chip instead. Each is an employee id, from
    the same `currentEmployeeId()` the site engineer comes from, so they are all
    `?employeeId=` links and none is a user id.

    All three AND with the controls above, server-side on the same
    specification. That is the whole reason they waited on echno-backend#626:
    this endpoint is paged, so a browser-side narrow would drop every match
    outside the fetched page and still look like an answer.
  */
  const peopleFilter = (slug: string) =>
    role === slug ? (employeeId ?? undefined) : undefined;
  const raisedById = peopleFilter('raiser');
  const verifiedById = peopleFilter('verifier');
  const closedById = peopleFilter('closer');
  const siteEngineerId =
    linkedEngineerId == null ? engineerChoice : String(linkedEngineerId);

  const chooseEngineer = (value: string) => {
    setEngineerChoice(value);
    if (linkedEngineerId != null) clear();
  };

  /*
    Every filter here is one the list endpoint understands, so filtering runs
    server-side. Nothing is narrowed in the browser: the endpoint is paged, and
    a client-side filter over one page would quietly hide matching rows.
  */
  const params = useMemo<NcrListParams>(
    () => ({
      projectId: projectId === ALL ? undefined : Number(projectId),
      inspectionId: inspectionId === ALL ? undefined : inspectionId,
      type: type === ALL ? undefined : (type as NcrType),
      status: status === ALL ? undefined : (status as NcrStatus),
      siteEngineerId:
        siteEngineerId === ALL ? undefined : Number(siteEngineerId),
      raisedById,
      verifiedById,
      closedById,
      open: openOnly ? true : undefined,
    }),
    [
      projectId,
      inspectionId,
      type,
      status,
      siteEngineerId,
      raisedById,
      verifiedById,
      closedById,
      openOnly,
    ]
  );

  const filtered =
    searchText !== '' || Object.values(params).some((value) => value != null);
  const clearFilters = () => {
    setProjectId(ALL);
    setInspectionId(ALL);
    setType(ALL);
    setStatus(ALL);
    setEngineerChoice(ALL);
    setOpenOnly(false);
    setSearchText('');
    if (employeeId != null) clear();
  };

  // A filter change starts again from the first page. Tracked during render
  // rather than in an effect, so the stale page is never requested.
  const filterKey = JSON.stringify([params, search]);
  const [pagedFor, setPagedFor] = useState(filterKey);
  if (pagedFor !== filterKey) {
    setPagedFor(filterKey);
    setPage(1);
  }

  const {
    data: pageData,
    isLoading,
    isError,
    refetch,
  } = useNcrPage({
    ...params,
    ...(search ? { search } : {}),
    page: page - 1,
    size: PAGE_SIZE,
  });

  // Counted on the server over every report the filters match, not over
  // the rows a page holds. The stats endpoint breaks down by status, so it
  // takes every filter except the status and the open-only switch; "In View"
  // is the list's own total, which does honour them.
  const {
    data: figures,
    isLoading: statsLoading,
    isError: statsFailed,
  } = useNcrStats({
    projectId: params.projectId,
    inspectionId: params.inspectionId,
    type: params.type,
    siteEngineerId: params.siteEngineerId,
    raisedById: params.raisedById,
    verifiedById: params.verifiedById,
    closedById: params.closedById,
    ...(search ? { search } : {}),
  });
  const stats = {
    total: pageData?.totalElements ?? 0,
    active: figures?.awaitingAction ?? 0,
    overdue: figures?.overdue ?? 0,
    critical: figures?.awaitingActionBySeverity[DefectSeverity.CRITICAL] ?? 0,
    closed: figures?.byStatus[NcrStatus.CLOSED] ?? 0,
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title="NCRs"
        description="Non-conformance reports and their sign-off through to closure"
        actions={<CreateNcrDialog />}
      />

      {chip && <ActiveFilterChip {...chip} />}

      <InspectionStats
        isLoading={statsLoading || isLoading}
        isError={statsFailed}
        stats={[
          {
            label: 'In View',
            separateRead: true,
            count: stats.total,
            icon: ShieldAlert,
            iconBg: 'bg-blue-50 dark:bg-blue-950/30',
            iconClass: 'text-blue-600 dark:text-blue-400',
          },
          {
            label: 'Awaiting Action',
            count: stats.active,
            icon: Wrench,
            description: 'not yet verified',
            valueClass: 'text-amber-600 dark:text-amber-400',
            iconBg: 'bg-amber-50 dark:bg-amber-950/30',
            iconClass: 'text-amber-600 dark:text-amber-400',
          },
          {
            label: 'Overdue',
            count: stats.overdue,
            icon: CalendarX2,
            description: 'past target date',
            valueClass: 'text-red-600 dark:text-red-400',
            iconBg: 'bg-red-50 dark:bg-red-950/30',
            iconClass: 'text-red-600 dark:text-red-400',
          },
          {
            label: 'Critical',
            count: stats.critical,
            icon: AlertTriangle,
            description: 'open and critical',
            valueClass: 'text-red-600 dark:text-red-400',
            iconBg: 'bg-red-50 dark:bg-red-950/30',
            iconClass: 'text-red-600 dark:text-red-400',
          },
          {
            label: 'Closed',
            count: stats.closed,
            icon: CheckCircle2,
            valueClass: 'text-emerald-600 dark:text-emerald-400',
            iconBg: 'bg-emerald-50 dark:bg-emerald-950/30',
            iconClass: 'text-emerald-600 dark:text-emerald-400',
          },
        ]}
      />

      <FilterBar onClear={filtered ? clearFilters : undefined}>
        <FilterField
          label="Project"
          htmlFor="ncr-filter-project"
          className="sm:w-56"
        >
          <Select value={projectId} onValueChange={chooseProject}>
            <SelectTrigger id="ncr-filter-project" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All Projects</SelectItem>
              {projects.map((project) => (
                <SelectItem key={project.id} value={String(project.id)}>
                  {project.projectName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FilterField>

        <FilterField
          label="Search"
          htmlFor="ncr-filter-search"
          className="sm:w-56"
        >
          <Input
            id="ncr-filter-search"
            type="search"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            placeholder="NCR number or title"
            className="w-full"
          />
        </FilterField>

        <FilterField
          label="Inspection"
          htmlFor="ncr-filter-inspection"
          className="sm:w-64"
        >
          <Select value={inspectionId} onValueChange={setInspectionId}>
            <SelectTrigger id="ncr-filter-inspection" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All Inspections</SelectItem>
              {inspectionChoices.map((inspection) => (
                <SelectItem key={inspection.id} value={inspection.id}>
                  {inspection.inspectionNumber} · {inspection.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FilterField>

        <FilterField label="Type" htmlFor="ncr-filter-type" className="sm:w-40">
          <Select value={type} onValueChange={setType}>
            <SelectTrigger id="ncr-filter-type" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All Types</SelectItem>
              {Object.values(NcrType).map((value) => (
                <SelectItem key={value} value={value}>
                  {ncrTypeLabels[value]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FilterField>

        <FilterField
          label="Status"
          htmlFor="ncr-filter-status"
          className="sm:w-52"
        >
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger id="ncr-filter-status" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All Statuses</SelectItem>
              {Object.values(NcrStatus).map((value) => (
                <SelectItem key={value} value={value}>
                  {ncrStatusLabels[value]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FilterField>

        <FilterField
          label="Site Engineer"
          htmlFor="ncr-filter-engineer"
          className="sm:w-52"
        >
          <Select value={siteEngineerId} onValueChange={chooseEngineer}>
            <SelectTrigger id="ncr-filter-engineer" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Anyone</SelectItem>
              {employees.map((employee) => (
                <SelectItem key={employee.id} value={String(employee.id)}>
                  {employee.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FilterField>

        {/*
            The punch list. Kept as its own control rather than folded into
            Status, because "not closed" spans six of the seven statuses.
          */}
        <FilterField label="Show" htmlFor="ncr-filter-open" className="sm:w-40">
          <Select
            value={openOnly ? 'OPEN' : ALL}
            onValueChange={(value) => setOpenOnly(value === 'OPEN')}
          >
            <SelectTrigger id="ncr-filter-open" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Everything</SelectItem>
              <SelectItem value="OPEN">Not Closed</SelectItem>
            </SelectContent>
          </Select>
        </FilterField>
      </FilterBar>

      <NcrTable
        ncrs={pageData?.content ?? []}
        isLoading={isLoading}
        filtered={filtered}
        emptyAction={<CreateNcrDialog />}
        onRetry={isError ? () => void refetch() : undefined}
      />

      {(pageData?.totalPages ?? 0) > 1 && (
        <Pagination
          currentPage={page}
          totalPages={pageData?.totalPages ?? 0}
          onPageChange={setPage}
        />
      )}
    </div>
  );
}

export default function NcrPage() {
  return (
    <AccessGate
      config={NCR_READ_ACCESS}
      subject="view NCRs"
      allowed="roles your organization has given this permission"
      backHref={routes.href}
      backLabel="Back to Home"
    >
      <NcrPageContent />
    </AccessGate>
  );
}
