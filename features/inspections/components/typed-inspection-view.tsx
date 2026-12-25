'use client';

/**
 * The list view behind the QA/QC and Safety pages.
 *
 * Both pages differ only in the inspection category they pin, so they share
 * one implementation rather than two near-identical copies.
 *
 * The axis is the **category**, not the type. `InspectionCategory` is what the
 * backend groups on, and its `defaultFor` maps seven types (quality,
 * structural, electrical, plumbing, finishing, progress and final) onto
 * QA_QC. Filtering on `InspectionType.QUALITY` instead, as this did, hid six
 * of those seven from the page the whole team looks at. Safety only appeared
 * to work because it maps one to one.
 */

import { useMemo, useState } from 'react';
import { CheckCircle2, ClipboardCheck, Clock, Percent } from 'lucide-react';
import { useProjects } from '@tornotron/echno-core/project/hooks';
import { PageHeader, Pagination } from '@/components/common';
import { Card } from '@/components/shadcn/card';
import {
  STATS_READ_SIZE,
  useInspectionPage,
  useInspectionStatsRows,
} from '@/hooks/inspection';
import {
  type InspectionCategory,
  InspectionType,
  defaultInspectionCategoryFor,
} from '@/types/inspection';
import { inspectionListStats } from '../lib/inspection-list-stats';
import { CreateInspectionDialog } from './create-inspection-dialog';
import {
  EMPTY_FILTERS,
  InspectionFilters,
  filtersToListParams,
  type InspectionFilterState,
} from './inspection-filters';
import { InspectionStats } from './inspection-stats';
import { InspectionTable } from './inspection-table';

/** Rows per page, as on the other paged lists. */
const PAGE_SIZE = 10;

interface TypedInspectionViewProps {
  /** The axis the page is pinned to, and the filter the server applies. */
  category: InspectionCategory;
  /**
   * Type the create dialog pins. A category spans several types, so this is
   * the one the page creates by default, not the one it lists.
   */
  createType: InspectionType;
  title: string;
  description: string;
  /**
   * Offers the trade filter. Trade is populated only for QA/QC inspections,
   * so it is noise on the safety page.
   */
  showTradeFilter?: boolean;
}

export function TypedInspectionView({
  category,
  createType,
  title,
  description,
  showTradeFilter = false,
}: TypedInspectionViewProps) {
  // Filtered, searched and paged by the server: narrowing in the browser
  // would only ever look at the rows already loaded.
  const { data: projects = [] } = useProjects();
  const [filters, setFilters] = useState<InspectionFilterState>(EMPTY_FILTERS);
  const [page, setPage] = useState(1);
  const listParams = useMemo(
    () => ({ category, ...filtersToListParams(filters) }),
    [category, filters]
  );
  const { data: pageData, isLoading } = useInspectionPage({
    ...listParams,
    page: page - 1,
    size: PAGE_SIZE,
  });
  const inspections = pageData?.content ?? [];
  const totalPages = pageData?.totalPages ?? 0;

  // The headline counts describe the whole category, not the filtered page.
  const statsQuery = useInspectionStatsRows({ category });
  const stats = useMemo(
    () =>
      inspectionListStats(
        statsQuery.data?.content ?? [],
        statsQuery.data?.totalElements ?? 0
      ),
    [statsQuery.data]
  );

  // Past one read of rows, the counts below Total cover the latest ones.
  const sampleNote = stats.sampled ? `, latest ${STATS_READ_SIZE}` : '';

  const changeFilters = (next: InspectionFilterState) => {
    setFilters(next);
    setPage(1);
  };

  /**
   * Whether this category covers more than one type, read off core's mapping
   * rather than listed here. QA/QC covers seven types and safety covers one,
   * so the type column earns its place on the first and is noise on the
   * second. Deriving it keeps the page correct if the backend moves a type
   * between categories; a list copied into web would quietly drift.
   */
  const spansSeveralTypes = useMemo(
    () =>
      Object.values(InspectionType).filter(
        (type) => defaultInspectionCategoryFor(type) === category
      ).length > 1,
    [category]
  );

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title={title}
        description={description}
        actions={<CreateInspectionDialog type={createType} />}
      />

      <InspectionStats
        isLoading={statsQuery.isLoading}
        stats={[
          {
            label: 'Total',
            count: stats.total,
            icon: ClipboardCheck,
            iconBg: 'bg-blue-50 dark:bg-blue-950/30',
            iconClass: 'text-blue-600 dark:text-blue-400',
          },
          {
            label: 'Open',
            count: stats.open,
            icon: Clock,
            description: `scheduled or in progress${sampleNote}`,
            valueClass: 'text-blue-600 dark:text-blue-400',
            iconBg: 'bg-blue-50 dark:bg-blue-950/30',
            iconClass: 'text-blue-600 dark:text-blue-400',
          },
          {
            label: 'Concluded',
            count: stats.concluded,
            icon: CheckCircle2,
            description: `completed, passed or failed${sampleNote}`,
            valueClass: 'text-emerald-600 dark:text-emerald-400',
            iconBg: 'bg-emerald-50 dark:bg-emerald-950/30',
            iconClass: 'text-emerald-600 dark:text-emerald-400',
          },
          {
            label: 'Avg. Compliance',
            count: `${stats.compliance}%`,
            icon: Percent,
            description: `across concluded${sampleNote}`,
            iconBg: 'bg-violet-50 dark:bg-violet-950/30',
            iconClass: 'text-violet-600 dark:text-violet-400',
          },
        ]}
      />

      <Card className="p-4">
        <InspectionFilters
          filters={filters}
          onChange={changeFilters}
          showTypeFilter={false}
          showTradeFilter={showTradeFilter}
          projects={projects.map((project) => ({
            id: project.id,
            name: project.projectName,
          }))}
        />
      </Card>

      <InspectionTable
        inspections={inspections}
        isLoading={isLoading}
        showType={spansSeveralTypes}
        emptyMessage={
          Object.keys(listParams).length > 1
            ? 'No inspections match the current filters.'
            : `No ${title.toLowerCase()} inspections yet. Create one to get started.`
        }
      />

      {totalPages > 1 && (
        <Pagination
          currentPage={page}
          totalPages={totalPages}
          onPageChange={setPage}
        />
      )}
    </div>
  );
}
