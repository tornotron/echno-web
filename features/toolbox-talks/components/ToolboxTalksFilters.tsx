'use client';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/shadcn/select';
import { X } from 'lucide-react';
import { useProjects } from '@tornotron/echno-core/project/hooks';
import { ToolboxTalkStatus } from '@tornotron/echno-core/toolbox-talks/types';
import { Button } from '@/components/shadcn/button';
import { Input } from '@/components/shadcn/input';
import { Label } from '@/components/shadcn/label';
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
    <div
      className="flex flex-wrap items-end gap-3"
      data-testid="toolbox-talks-filters"
    >
      <Field label="Project" htmlFor="filter-project">
        <Select
          value={String(filters.projectId ?? '')}
          onValueChange={(nextValue) => patch({ projectId: nextValue })}
        >
          <SelectTrigger id="filter-project" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={String(ALL)}>All projects</SelectItem>
            {projects.map((project) => (
              <SelectItem key={project.id} value={String(String(project.id))}>
                {project.projectName}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <Field label="Status" htmlFor="filter-status">
        <Select
          value={String(filters.status ?? '')}
          onValueChange={(nextValue) => patch({ status: nextValue })}
        >
          <SelectTrigger id="filter-status" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={String(ALL)}>All statuses</SelectItem>
            {Object.values(ToolboxTalkStatus).map((status) => (
              <SelectItem key={status} value={String(status)}>
                {toolboxTalkStatusLabels[status]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <Field label="From" htmlFor="filter-from">
        <Input
          id="filter-from"
          type="date"
          className="w-full sm:w-40"
          value={filters.fromDate}
          onChange={(event) => patch({ fromDate: event.target.value })}
        />
      </Field>
      <Field label="To" htmlFor="filter-to">
        <Input
          id="filter-to"
          type="date"
          className="w-full sm:w-40"
          value={filters.toDate}
          onChange={(event) => patch({ toDate: event.target.value })}
        />
      </Field>
      {hasActiveFilters(filters) && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onChange(EMPTY_FILTERS)}
        >
          <X className="size-4" />
          Clear
        </Button>
      )}
    </div>
  );
}

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor} className="text-muted-foreground text-xs">
        {label}
      </Label>
      {children}
    </div>
  );
}
