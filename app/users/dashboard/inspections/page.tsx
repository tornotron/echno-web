'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Calendar,
  ClipboardCheck,
  Clock,
  Plus,
} from 'lucide-react';
import { Button } from '@/components/shadcn/button';
import {
  ActiveFilterChip,
  PageHeader,
  Pagination,
  SearchAndFilter,
} from '@/components/common';
import { useEmployeeFilterFromParams } from '@/hooks/use-employee-filter';
import { useDebounce } from '@/hooks/use-debounce';
import {
  InspectionStatus,
  InspectionType,
  InspectionResult,
} from '@/types/inspection';
import {
  STATS_READ_SIZE,
  useInspectionPage,
  useInspectionStatsRows,
} from '@/hooks/inspection';
import { useProjects } from '@tornotron/echno-core/project/hooks';
import { InspectionStats } from '@/features/inspections/components/inspection-stats';
import { InspectionTable } from '@/features/inspections/components/inspection-table';
import { inspectionListStats } from '@/features/inspections/lib/inspection-list-stats';
import { routes } from '@/nav';
import { AccessGate } from '@/components/common/access-gate';
import {
  INSPECTION_READ_ACCESS,
  INSPECTION_CREATE_ACCESS,
} from '@/nav/access/roles';
import { Can } from '@/components/common/can';

/** Rows per page, as on the QA/QC, Safety and NCR lists. */
const PAGE_SIZE = 10;

/**
 * Every inspection across categories.
 *
 * Search, filters and paging all run on the server. The page used to read the
 * list endpoint's first page of 20 and count, search and page those in the
 * browser, so its totals stopped at 20 and its search missed everything past
 * them.
 */
function InspectionsPageContent() {
  const { data: projects = [] } = useProjects();
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const search = useDebounce(searchQuery.trim(), 300);
  const [statusFilter, setStatusFilter] = useState<InspectionStatus | 'all'>(
    'all'
  );
  const [typeFilter, setTypeFilter] = useState<InspectionType | 'all'>('all');
  const [resultFilter, setResultFilter] = useState<InspectionResult | 'all'>(
    'all'
  );
  const [projectFilter, setProjectFilter] = useState<number | 'all'>('all');

  // The inspector filter arrives from an employee's page and is part of the
  // list request, so the totals and pages cover that inspector only.
  const {
    employeeId: inspectorId,
    chip,
    clear: clearInspector,
  } = useEmployeeFilterFromParams({ roles: { inspector: {} } });

  const listParams = useMemo(
    () => ({
      ...(search ? { search } : {}),
      ...(statusFilter === 'all' ? {} : { status: statusFilter }),
      ...(typeFilter === 'all' ? {} : { type: typeFilter }),
      ...(resultFilter === 'all' ? {} : { result: resultFilter }),
      ...(projectFilter === 'all' ? {} : { projectId: projectFilter }),
      ...(inspectorId === null ? {} : { inspectorId }),
    }),
    [search, statusFilter, typeFilter, resultFilter, projectFilter, inspectorId]
  );
  const { data: pageData, isLoading } = useInspectionPage({
    ...listParams,
    page: currentPage - 1,
    size: PAGE_SIZE,
  });
  const inspections = pageData?.content ?? [];

  const statsQuery = useInspectionStatsRows();
  const stats = useMemo(
    () =>
      inspectionListStats(
        statsQuery.data?.content ?? [],
        statsQuery.data?.totalElements ?? 0
      ),
    [statsQuery.data]
  );
  const sampleNote = stats.sampled ? `Latest ${STATS_READ_SIZE}` : undefined;

  const hasActiveFilters = Object.keys(listParams).length > 0;

  const clearFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setTypeFilter('all');
    setResultFilter('all');
    setProjectFilter('all');
    setCurrentPage(1);
    if (inspectorId !== null) clearInspector();
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title="Work Inspection Reports"
        description="Track and manage construction site inspections"
        actions={
          <Can config={INSPECTION_CREATE_ACCESS}>
            <Button asChild className="w-full sm:w-auto">
              <Link href={routes.inspections.new}>
                <Plus className="mr-2 h-4 w-4" />
                New Inspection
              </Link>
            </Button>
          </Can>
        }
      />

      <InspectionStats
        isLoading={statsQuery.isLoading}
        stats={[
          {
            label: 'Total Inspections',
            count: stats.total,
            icon: ClipboardCheck,
            description: 'All time',
            iconBg: 'bg-blue-50 dark:bg-blue-950/30',
            iconClass: 'text-blue-600 dark:text-blue-400',
          },
          {
            label: 'Scheduled',
            count: stats.scheduled,
            icon: Calendar,
            description: sampleNote,
            valueClass: 'text-blue-600 dark:text-blue-400',
            iconBg: 'bg-blue-50 dark:bg-blue-950/30',
            iconClass: 'text-blue-600 dark:text-blue-400',
          },
          {
            label: 'In Progress',
            count: stats.inProgress,
            icon: Clock,
            description: sampleNote,
            valueClass: 'text-amber-600 dark:text-amber-400',
            iconBg: 'bg-amber-50 dark:bg-amber-950/30',
            iconClass: 'text-amber-600 dark:text-amber-400',
          },
          {
            label: 'Defects Found',
            count: stats.defects,
            icon: AlertTriangle,
            description: sampleNote,
            valueClass: 'text-red-600 dark:text-red-400',
            iconBg: 'bg-red-50 dark:bg-red-950/30',
            iconClass: 'text-red-600 dark:text-red-400',
          },
        ]}
      />

      {chip && (
        <ActiveFilterChip
          {...chip}
          onDismiss={() => {
            setCurrentPage(1);
            chip.onDismiss();
          }}
        />
      )}

      <SearchAndFilter
        variant="card"
        searchValue={searchQuery}
        onSearchChange={(value: string) => {
          setSearchQuery(value);
          setCurrentPage(1);
        }}
        searchPlaceholder="Search by number, title or location..."
        hasActiveFilters={hasActiveFilters}
        onClearFilters={clearFilters}
        filters={[
          {
            placeholder: 'Status',
            options: [
              { value: 'all', label: 'All Statuses' },
              { value: InspectionStatus.SCHEDULED, label: 'Scheduled' },
              { value: InspectionStatus.IN_PROGRESS, label: 'In Progress' },
              { value: InspectionStatus.COMPLETED, label: 'Completed' },
              { value: InspectionStatus.PASSED, label: 'Passed' },
              { value: InspectionStatus.FAILED, label: 'Failed' },
              {
                value: InspectionStatus.PASSED_WITH_REMARKS,
                label: 'Passed with Remarks',
              },
              { value: InspectionStatus.CANCELLED, label: 'Cancelled' },
            ],
            value: statusFilter,
            onChange: (value) => {
              setStatusFilter(value as InspectionStatus | 'all');
              setCurrentPage(1);
            },
          },
          {
            placeholder: 'Type',
            options: [
              { value: 'all', label: 'All Types' },
              { value: InspectionType.SAFETY, label: 'Safety' },
              { value: InspectionType.QUALITY, label: 'Quality' },
              { value: InspectionType.PROGRESS, label: 'Progress' },
              { value: InspectionType.FINAL, label: 'Final' },
              { value: InspectionType.STRUCTURAL, label: 'Structural' },
              { value: InspectionType.ELECTRICAL, label: 'Electrical' },
              { value: InspectionType.PLUMBING, label: 'Plumbing' },
              { value: InspectionType.FINISHING, label: 'Finishing' },
              { value: InspectionType.COMPLIANCE, label: 'Compliance' },
            ],
            value: typeFilter,
            onChange: (value) => {
              setTypeFilter(value as InspectionType | 'all');
              setCurrentPage(1);
            },
          },
          {
            placeholder: 'Result',
            options: [
              { value: 'all', label: 'All Results' },
              { value: InspectionResult.PASSED, label: 'Passed' },
              { value: InspectionResult.FAILED, label: 'Failed' },
              {
                value: InspectionResult.PASSED_WITH_REMARKS,
                label: 'Passed with Remarks',
              },
              { value: InspectionResult.PENDING, label: 'Pending' },
            ],
            value: resultFilter,
            onChange: (value) => {
              setResultFilter(value as InspectionResult | 'all');
              setCurrentPage(1);
            },
          },
          {
            placeholder: 'Project',
            options: [
              { value: 'all', label: 'All Projects' },
              ...projects.map((project) => ({
                value: project.id.toString(),
                label: project.projectName,
              })),
            ],
            value: projectFilter.toString(),
            onChange: (value) => {
              setProjectFilter(
                value === 'all' ? 'all' : Number.parseInt(value)
              );
              setCurrentPage(1);
            },
          },
        ]}
      />

      <InspectionTable
        inspections={inspections}
        isLoading={isLoading}
        emptyMessage={
          hasActiveFilters
            ? "Try adjusting your filters to find what you're looking for."
            : 'Schedule your first inspection to get started.'
        }
      />

      {(pageData?.totalPages ?? 0) > 1 && (
        <Pagination
          currentPage={currentPage}
          totalPages={pageData?.totalPages ?? 0}
          onPageChange={setCurrentPage}
        />
      )}
    </div>
  );
}

export default function InspectionsPage() {
  return (
    <AccessGate
      config={INSPECTION_READ_ACCESS}
      subject="view inspections"
      allowed="roles your organization has given this permission"
      backHref={routes.href}
      backLabel="Back to Home"
    >
      <InspectionsPageContent />
    </AccessGate>
  );
}
