'use client';

import { useProjects } from '@tornotron/echno-core/project/hooks';
import { ToolboxTalkStatus } from '@tornotron/echno-core/toolbox-talks/types';
import { FilterBar, FilterField } from '@/components/common/filter-bar';
import { DateRangePicker } from '@/components/shadcn/date-picker';
import { toolboxTalkStatusLabels } from '../lib/labels';

export const ALL = 'ALL';

export interface ToolboxTalkFilterState {
  projectId: string;
  status: string;
  fromDate: string;
  toDate: string;
}

export const EMPTY_FILTERS: ToolboxTalkFilterState = {
  projectId: ALL,
  status: ALL,
  fromDate: '',
  toDate: '',
};

export function hasActiveFilters(filters: ToolboxTalkFilterState): boolean {
  return (
    filters.projectId !== ALL ||
    filters.status !== ALL ||
    filters.fromDate !== '' ||
    filters.toDate !== ''
  );
}

const SELECT_CLASS =
  'border-input bg-background h-9 w-full rounded-lg border px-2 text-sm shadow-xs focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none';

interface ToolboxTalksFiltersProps {
  filters: ToolboxTalkFilterState;
  onChange: (filters: ToolboxTalkFilterState) => void;
}

export function ToolboxTalksFilters({
  filters,
  onChange,
}: ToolboxTalksFiltersProps) {
  const { data: projects = [] } = useProjects();
  const patch = (changes: Partial<ToolboxTalkFilterState>) =>
    onChange({ ...filters, ...changes });

  return (
    <FilterBar
      onClear={
        hasActiveFilters(filters) ? () => onChange(EMPTY_FILTERS) : undefined
      }
    >
      <FilterField label="Project" htmlFor="filter-project" className="sm:w-64">
        <select
          id="filter-project"
          className={SELECT_CLASS}
          value={filters.projectId}
          onChange={(event) => patch({ projectId: event.target.value })}
        >
          <option value={ALL}>All projects</option>
          {projects.map((project) => (
            <option key={project.id} value={String(project.id)}>
              {project.projectName}
            </option>
          ))}
        </select>
      </FilterField>
      <FilterField label="Status" htmlFor="filter-status">
        <select
          id="filter-status"
          className={SELECT_CLASS}
          value={filters.status}
          onChange={(event) => patch({ status: event.target.value })}
        >
          <option value={ALL}>All statuses</option>
          {Object.values(ToolboxTalkStatus).map((status) => (
            <option key={status} value={status}>
              {toolboxTalkStatusLabels[status]}
            </option>
          ))}
        </select>
      </FilterField>
      <FilterField label="Dates" htmlFor="filter-from" className="sm:w-64">
        <DateRangePicker
          fromId="filter-from"
          className="w-full"
          from={filters.fromDate}
          to={filters.toDate}
          onChange={({ from, to }) => patch({ fromDate: from, toDate: to })}
        />
      </FilterField>
    </FilterBar>
  );
}
