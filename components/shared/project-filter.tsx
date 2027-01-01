'use client';

import { FilterField } from '@/components/common/filter-bar';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/shadcn/select';

/** The project picker that leads the filter bar of a one-project page. */
export function ProjectFilter({
  projects,
  projectId,
  onChange,
  id = 'project-filter',
}: {
  projects: readonly { id: number; projectName: string }[];
  projectId: number | undefined;
  onChange: (id: number) => void;
  id?: string;
}) {
  return (
    <FilterField label="Project" htmlFor={id} className="sm:w-64">
      <Select
        value={projectId === undefined ? '' : String(projectId)}
        onValueChange={(value) => onChange(Number(value))}
      >
        <SelectTrigger id={id} className="w-full">
          <SelectValue placeholder="Project" />
        </SelectTrigger>
        <SelectContent>
          {projects.map((project) => (
            <SelectItem key={project.id} value={String(project.id)}>
              {project.projectName}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </FilterField>
  );
}
