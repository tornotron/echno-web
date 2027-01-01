'use client';

import { formatDateMedium } from '@/lib/utils/date-utils';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Megaphone, Plus } from 'lucide-react';
import { getErrorMessage } from '@tornotron/echno-core';
import { useEmployeeLookup } from '@tornotron/echno-core/employee/hooks';
import { useProjects } from '@tornotron/echno-core/project/hooks';
import { useToolboxTalks } from '@tornotron/echno-core/toolbox-talks/hooks';
import type {
  ToolboxTalkListParams,
  ToolboxTalkStatus,
} from '@tornotron/echno-core/toolbox-talks/types';
import {
  EmptyState,
  ErrorState,
  ListSkeleton,
  Pagination,
} from '@/components/common';
import { Card } from '@/components/shadcn/card';
import { Badge } from '@/components/shadcn/badge';
import { Button } from '@/components/shadcn/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/shadcn/table';
import { routes } from '@/nav';
import { toolboxTalkStatusLabels } from '../lib/labels';
import {
  ALL,
  EMPTY_FILTERS,
  hasActiveFilters,
  ToolboxTalksFilters,
  type ToolboxTalkFilterState,
} from './ToolboxTalksFilters';
import { ToolboxTalkLocation } from './ToolboxTalkLocation';
import { Can } from '@/components/common/can';
import { TOOLBOX_TALK_CREATE_ACCESS } from '@/nav/access/roles';

const PAGE_SIZE = 20;

function toListParams(
  filters: ToolboxTalkFilterState,
  pageNo: number
): ToolboxTalkListParams {
  return {
    projectId:
      filters.projectId === ALL ? undefined : Number(filters.projectId),
    status:
      filters.status === ALL
        ? undefined
        : (filters.status as ToolboxTalkStatus),
    from: filters.fromDate || undefined,
    to: filters.toDate || undefined,
    pageNo,
    pageSize: PAGE_SIZE,
  };
}

export function ToolboxTalksList() {
  const [filters, setFilters] = useState<ToolboxTalkFilterState>(EMPTY_FILTERS);
  const [page, setPage] = useState(0);
  const { data, isLoading, isError, error, refetch } = useToolboxTalks(
    toListParams(filters, page)
  );
  const { data: projects = [] } = useProjects();
  const { data: employees = [] } = useEmployeeLookup();

  const projectName = useMemo(() => {
    const byId = new Map(
      projects.map((project) => [project.id, project.projectName])
    );
    return (id: number) => byId.get(id) ?? `#${id}`;
  }, [projects]);
  const employeeName = useMemo(() => {
    const byId = new Map(
      employees.map((employee) => [employee.id, employee.name])
    );
    return (id: number) => byId.get(id) ?? `#${id}`;
  }, [employees]);

  return (
    <div className="space-y-4 sm:space-y-6" data-testid="toolbox-talks-list">
      <ToolboxTalksFilters
        filters={filters}
        onChange={(next) => {
          setFilters(next);
          setPage(0);
        }}
      />
      <Card className="gap-0 overflow-hidden py-0">
        {isLoading && <ListSkeleton />}
        {isError && (
          <ErrorState
            title="The talks could not be loaded"
            description={getErrorMessage(error)}
            onRetry={() => void refetch()}
          />
        )}
        {data && data.content.length === 0 && (
          <EmptyState
            icon={Megaphone}
            title={
              hasActiveFilters(filters)
                ? 'No talks match these filters'
                : 'No talks recorded yet'
            }
            description={
              hasActiveFilters(filters)
                ? 'Widen the filters to see more.'
                : 'Each safety briefing is listed here with its topic, its place and who attended.'
            }
            action={
              !hasActiveFilters(filters) && (
                <Can config={TOOLBOX_TALK_CREATE_ACCESS}>
                  <Button size="sm" asChild>
                    <Link href={routes.toolboxTalks.new}>
                      <Plus className="size-4" />
                      New talk
                    </Link>
                  </Button>
                </Can>
              )
            }
          />
        )}
        {data && data.content.length > 0 && (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Topic</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Project</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Conductor</TableHead>
                  <TableHead className="text-right">Attendees</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.content.map((talk) => (
                  <TableRow key={talk.id}>
                    <TableCell>
                      <Link
                        href={routes.toolboxTalks.detail(talk.id).href}
                        className="font-medium hover:underline"
                      >
                        {talk.topic}
                      </Link>
                    </TableCell>
                    <TableCell>
                      {formatDateMedium(talk.talkDate)}
                      {talk.talkTime && (
                        <span className="text-muted-foreground">
                          {' '}
                          {talk.talkTime.slice(0, 5)}
                        </span>
                      )}
                    </TableCell>
                    <TableCell>{projectName(talk.projectId)}</TableCell>
                    <TableCell className="text-xs">
                      <ToolboxTalkLocation
                        projectId={talk.projectId}
                        spatialNodeId={talk.spatialNodeId}
                      />
                    </TableCell>
                    <TableCell>
                      {employeeName(talk.conductorEmployeeId)}
                    </TableCell>
                    <TableCell className="text-right">
                      {talk.attendees.length}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          talk.status === 'RECORDED' ? 'default' : 'outline'
                        }
                      >
                        {toolboxTalkStatusLabels[talk.status]}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <Pagination
              className="flex-wrap gap-3 border-t"
              currentPage={data.page + 1}
              totalPages={Math.max(data.totalPages, 1)}
              onPageChange={(next) => setPage(next - 1)}
            />
          </>
        )}
      </Card>
    </div>
  );
}
