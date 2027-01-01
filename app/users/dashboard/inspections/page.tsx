'use client';

import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  ClipboardCheck,
  Clock,
  Plus,
} from 'lucide-react';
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
  useInspectionPage,
  useInspectionStats,
  useNcrPage,
} from '@/hooks/inspection';
import { useProjects } from '@tornotron/echno-core/project/hooks';
import { InspectionStats } from '@/features/inspections/components/inspection-stats';
import { InspectionTable } from '@/features/inspections/components/inspection-table';
import { routes } from '@/nav';
import { AccessGate } from '@/components/common/access-gate';
import {
  INSPECTION_READ_ACCESS,
  INSPECTION_CREATE_ACCESS,
  NCR_READ_ACCESS,
} from '@/nav/access/roles';
import { useCan } from '@/hooks/use-can';
import { ActionRibbon } from '@/components/shared/action-ribbon';
import { AttentionCard } from '@/components/shared/attention-card';
import { selectInspectionAttention } from '@/lib/dashboard/attention';
import Link from 'next/link';
import { Button } from '@/components/shadcn/button';

/** Scheduled inspections read for the Needs Attention card. */
const ATTENTION_READ_SIZE = 100;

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
  const {
    data: pageData,
    isLoading,
    isError,
    refetch,
  } = useInspectionPage({
    ...listParams,
    page: currentPage - 1,
    size: PAGE_SIZE,
  });
  const inspections = pageData?.content ?? [];

  // Counted on the server over every inspection the caller can see, so the
  // figures do not stop at the rows a page holds.
  const statsQuery = useInspectionStats();
  const figures = statsQuery.data;

  const hasActiveFilters = Object.keys(listParams).length > 0;

  const { allowed: canCreate } = useCan(INSPECTION_CREATE_ACCESS);
  const { allowed: canReadNcrs } = useCan(NCR_READ_ACCESS);
  const scheduledQuery = useInspectionPage({
    status: InspectionStatus.SCHEDULED,
    page: 0,
    size: ATTENTION_READ_SIZE,
  });
  const openNcrQuery = useNcrPage(
    { status: 'open', page: 0, size: 20 },
    { enabled: canReadNcrs }
  );
  const attention = selectInspectionAttention(
    scheduledQuery.data?.content ?? [],
    canReadNcrs ? (openNcrQuery.data?.content ?? []) : [],
    new Date(),
    {
      openNcrTotal: canReadNcrs ? openNcrQuery.data?.totalElements : 0,
    }
  );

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
      />

      <ActionRibbon
        label="Inspection actions"
        actions={[
          {
            label: 'New Inspection',
            icon: Plus,
            href: routes.inspections.new,
            hidden: !canCreate,
          },
        ]}
      />

      <InspectionStats
        isLoading={statsQuery.isLoading}
        isError={statsQuery.isError}
        stats={[
          {
            label: 'Total Inspections',
            count: figures?.total ?? 0,
            icon: ClipboardCheck,
            description: 'All time',
            iconBg: 'bg-blue-50 dark:bg-blue-950/30',
            iconClass: 'text-blue-600 dark:text-blue-400',
          },
          {
            label: 'Scheduled',
            count: figures?.byStatus[InspectionStatus.SCHEDULED] ?? 0,
            icon: Calendar,
            valueClass: 'text-blue-600 dark:text-blue-400',
            iconBg: 'bg-blue-50 dark:bg-blue-950/30',
            iconClass: 'text-blue-600 dark:text-blue-400',
          },
          {
            label: 'In Progress',
            count: figures?.byStatus[InspectionStatus.IN_PROGRESS] ?? 0,
            icon: Clock,
            valueClass: 'text-amber-600 dark:text-amber-400',
            iconBg: 'bg-amber-50 dark:bg-amber-950/30',
            iconClass: 'text-amber-600 dark:text-amber-400',
          },
          {
            label: 'Defects Found',
            count: figures?.defectsFound ?? 0,
            icon: AlertTriangle,
            valueClass: 'text-red-600 dark:text-red-400',
            iconBg: 'bg-red-50 dark:bg-red-950/30',
            iconClass: 'text-red-600 dark:text-red-400',
          },
        ]}
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="min-w-0 space-y-4 sm:space-y-6 xl:col-span-2">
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
            onRetry={isError ? () => void refetch() : undefined}
            filtered={hasActiveFilters}
            emptyAction={
              canCreate && (
                <Button asChild size="sm">
                  <Link href={routes.inspections.new}>New Inspection</Link>
                </Button>
              )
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

        {/* Information column: operations live on the action ribbon. */}
        <div className="space-y-6">
          <AttentionCard
            data-testid="inspections-attention"
            description="Inspections past their date and open NCRs"
            items={attention.items}
            total={attention.total}
            isLoading={scheduledQuery.isLoading}
            emptyText="Nothing overdue or open"
          />
        </div>
      </div>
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
