'use client';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/shadcn/select';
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
        <Select
          value={filters.projectId}
          onValueChange={(next) => patch({ projectId: next })}
        >
          <SelectTrigger id="filter-project" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All projects</SelectItem>
            {projects.map((project) => (
              <SelectItem key={project.id} value={String(project.id)}>
                {project.projectName}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FilterField>
      <FilterField label="Status" htmlFor="filter-status">
        <Select
          value={filters.status}
          onValueChange={(next) => patch({ status: next })}
        >
          <SelectTrigger id="filter-status" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All statuses</SelectItem>
            {Object.values(ToolboxTalkStatus).map((status) => (
              <SelectItem key={status} value={status}>
                {toolboxTalkStatusLabels[status]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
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
