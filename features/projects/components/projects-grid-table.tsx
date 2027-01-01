'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { Card } from '@/components/shadcn/card';
import { Button } from '@/components/shadcn/button';
import { Input } from '@/components/shadcn/input';
import { Pagination } from '@/components/common';
import {
  Empty,
  EmptyMedia,
  EmptyHeader,
  EmptyTitle,
  EmptyDescription,
} from '@/components/shadcn/empty';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/shadcn/select';
import { FolderKanban, Plus, Search } from 'lucide-react';
import {
  ProjectStatus,
  getProjectStatusLabel,
} from '@tornotron/echno-core/project/types';
import type { ProjectSummary } from '@tornotron/echno-core/project/types';
import { routes } from '@/nav';
import { usePrefetchProject } from '@tornotron/echno-core/project/hooks';
import { cn } from '@/lib/utils/index';
import { ProjectCard, projectStatusDot } from './project-card';
import { Can } from '@/components/common/can';
import { PROJECT_CREATE_ACCESS } from '@/nav/access/roles';

interface ProjectFilters {
  search: string;
  status: ProjectStatus | 'all';
}

/** Live work first, finished and abandoned work last: in the tabs and the grid. */
const STATUS_ORDER = [
  ProjectStatus.open,
  ProjectStatus.onHold,
  ProjectStatus.approved,
  ProjectStatus.upcoming,
  ProjectStatus.completed,
  ProjectStatus.closed,
  ProjectStatus.cancelled,
  ProjectStatus.dropped,
];

interface ProjectsGridTableProps {
  /**
   * Project summaries from `useProjectSummaries`: every scalar of the full
   * project plus `memberCount` and `taskCount`. The grid never reads the
   * team or the tasks themselves, so the summary is all it asks for.
   */
  projects: ProjectSummary[];
}

export function ProjectsGridTable({ projects }: ProjectsGridTableProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(12);
  const [filters, setFilters] = useState<ProjectFilters>({
    search: '',
    status: 'all',
  });
  const [now] = useState(() => new Date());
  const prefetchProject = usePrefetchProject();

  const handleFilterChange = (
    key: keyof ProjectFilters,
    value: string | ProjectStatus
  ) => {
    setFilters({ ...filters, [key]: value });
    setCurrentPage(1);
  };

  const searchedProjects = useMemo(() => {
    const term = filters.search.trim().toLowerCase();
    return projects
      .filter((project) =>
        [
          project.projectName,
          project.projectAddress,
          project.projectCity,
          project.projectState,
        ].some((text) => text?.toLowerCase().includes(term))
      )
      .toSorted(
        (a, b) =>
          STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status)
      );
  }, [projects, filters.search]);

  /* Counts follow the search, so a tab never promises more than it shows. */
  const statusTabs = useMemo(
    () => [
      { value: 'all' as const, label: 'All', count: searchedProjects.length },
      ...STATUS_ORDER.filter((status) =>
        projects.some((p) => p.status === status)
      ).map((status) => ({
        value: status,
        label: getProjectStatusLabel(status),
        count: searchedProjects.filter((p) => p.status === status).length,
      })),
    ],
    [projects, searchedProjects]
  );

  const filteredProjects =
    filters.status === 'all'
      ? searchedProjects
      : searchedProjects.filter((p) => p.status === filters.status);

  const totalPages = Math.ceil(filteredProjects.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedProjects = filteredProjects.slice(
    startIndex,
    startIndex + itemsPerPage
  );
  const endIndex = Math.min(startIndex + itemsPerPage, filteredProjects.length);

  return (
    <div className="space-y-4 sm:space-y-6">
      <Card className="flex-row flex-wrap items-center gap-3 px-5 py-3">
        <div
          role="group"
          aria-label="Filter by status"
          className="-mx-1 flex max-w-full gap-1 overflow-x-auto p-1"
        >
          {statusTabs.map(({ value, label, count }) => {
            const active = filters.status === value;
            return (
              <button
                key={value}
                type="button"
                aria-pressed={active}
                onClick={() => handleFilterChange('status', value)}
                className={cn(
                  'focus-visible:ring-ring flex h-8 shrink-0 cursor-pointer items-center gap-2 rounded-lg px-3 text-sm whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:outline-none',
                  active
                    ? 'bg-primary text-primary-foreground font-medium'
                    : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                )}
              >
                {value !== 'all' && !active && (
                  <span
                    aria-hidden="true"
                    className={cn(
                      'size-2 rounded-full',
                      projectStatusDot(value)
                    )}
                  />
                )}
                {label}
                <span className="text-xs tabular-nums">{count}</span>
              </button>
            );
          })}
        </div>
        <div className="relative w-full sm:ml-auto sm:w-64">
          <Search className="text-muted-foreground absolute top-1/2 left-3 size-3.5 -translate-y-1/2" />
          <Input
            value={filters.search}
            onChange={(e) => handleFilterChange('search', e.target.value)}
            placeholder="Search name or place…"
            aria-label="Search projects"
            className="h-8 pl-8 text-sm"
          />
        </div>
      </Card>

      {paginatedProjects.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {paginatedProjects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              now={now}
              onIntent={() => prefetchProject(project.id)}
            />
          ))}
        </div>
      ) : (
        <Card className="px-5 py-8">
          <Empty variant="inline">
            <EmptyMedia variant="icon">
              <FolderKanban className="size-6" />
            </EmptyMedia>
            <EmptyHeader>
              <EmptyTitle>No projects found</EmptyTitle>
              <EmptyDescription>
                {filters.search || filters.status !== 'all'
                  ? "Try adjusting your filters to find what you're looking for."
                  : 'Get started by creating your first project.'}
              </EmptyDescription>
            </EmptyHeader>
            {!filters.search && filters.status === 'all' && (
              <Can config={PROJECT_CREATE_ACCESS}>
                <Button asChild>
                  <Link href={routes.projects.allProjects.new}>
                    <Plus className="mr-2 h-4 w-4" />
                    Create Project
                  </Link>
                </Button>
              </Can>
            )}
          </Empty>
        </Card>
      )}

      {filteredProjects.length > 0 && (
        <Card className="flex-row flex-wrap items-center justify-between gap-3 px-5 py-3">
          <span className="text-muted-foreground text-sm tabular-nums">
            {startIndex + 1}–{endIndex} of {filteredProjects.length} projects
          </span>
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
          />
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground text-xs whitespace-nowrap">
              Projects per page
            </span>
            <Select
              value={itemsPerPage.toString()}
              onValueChange={(v) => {
                setItemsPerPage(Number(v));
                setCurrentPage(1);
              }}
            >
              <SelectTrigger className="h-8 w-16 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[8, 12, 16, 24].map((n) => (
                  <SelectItem key={n} value={String(n)}>
                    {n}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </Card>
      )}
    </div>
  );
}
