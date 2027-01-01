'use client';

import { ChartEmpty } from '@/components/shadcn/chart';
import { isTaskComplete } from '@/lib/tasks/is-task-complete';
import { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import {
  GanttCreateMarkerTrigger,
  GanttFeatureItem,
  GanttFeatureList,
  GanttFeatureListGroup,
  GanttHeader,
  GanttMarker,
  GanttProvider,
  GanttSidebar,
  GanttSidebarItem,
  GanttTimeline,
  GanttToday,
  type GanttFeature,
  type GanttMarkerProps,
  type GanttStatus,
  type Range,
} from '@/components/kibo-ui/gantt';
import { Badge } from '@/components/ui/badge';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from '@/components/ui/context-menu';
import { markFinishingTasks as markFinish } from '@/lib/schedule/finishing-tasks';
import { cn } from '@/lib/utils/index';
import {
  Task,
  TaskStatus,
  getTaskStatusLabel,
} from '@tornotron/echno-core/task/types';

type ProjectGanttTask = Task & {
  ganttId: string;
  setsFinish?: boolean;
  endsNearFinish?: boolean;
};

type LegendItem = {
  label: string;
  color: string;
  marker?: boolean;
};

const LEGEND_ITEMS: LegendItem[] = [
  { label: 'Sets the finish date', color: 'var(--chart-negative)' },
  { label: 'Within 7 days of the finish', color: 'var(--chart-caution)' },
  { label: 'In progress', color: 'var(--chart-1)' },
  { label: 'Completed', color: 'var(--chart-positive)' },
  { label: 'Upcoming', color: 'var(--chart-neutral)' },
  { label: 'Today', color: 'var(--chart-negative)', marker: true },
];

const STATUS_COLORS: Record<TaskStatus, string> = {
  [TaskStatus.upcoming]: 'var(--chart-neutral)',
  [TaskStatus.onGoing]: 'var(--chart-1)',
  [TaskStatus.onHold]: 'var(--chart-caution)',
  [TaskStatus.completed]: 'var(--chart-positive)',
};

/** Adds the chart id to each task, with the finish marks shared with the Schedule tab banner. */
function markFinishingTasks(tasks: Task[]): ProjectGanttTask[] {
  return markFinish(tasks).tasks.map((task) => ({
    ...task,
    ganttId: String(task.id ?? `${task.projectId}-${task.title}`),
  }));
}

function getTaskDisplayColor(task: ProjectGanttTask): string {
  if (task.setsFinish) return 'var(--chart-negative)';
  if (task.endsNearFinish) return 'var(--chart-caution)';
  if (isTaskComplete(task)) return STATUS_COLORS[TaskStatus.completed];
  return STATUS_COLORS[task.status] ?? 'var(--chart-neutral)';
}

function toGanttFeature(task: ProjectGanttTask): GanttFeature | null {
  if (!task.startDate || !task.endDate) {
    return null;
  }

  const color = getTaskDisplayColor(task);
  let statusLabel = getTaskStatusLabel(task.status);
  if (task.setsFinish) {
    statusLabel = 'Sets the finish date';
  } else if (task.endsNearFinish) {
    statusLabel = 'Within 7 days of the finish';
  }

  const status: GanttStatus = {
    id: `${task.ganttId}-status`,
    name: statusLabel,
    color,
  };

  const lane = task.category?.name || 'General';

  return {
    id: task.ganttId,
    name: task.title,
    startAt: task.startDate,
    endAt: task.endDate,
    lane,
    status,
  };
}

function FeatureCard({
  task,
  onSelectTask,
}: {
  task: ProjectGanttTask;
  onSelectTask?: (task: ProjectGanttTask) => void;
}) {
  const color = getTaskDisplayColor(task);

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <button
          className="h-full w-full"
          onClick={() => onSelectTask?.(task)}
          type="button"
        >
          <div
            className={cn(
              'relative flex h-full w-full items-center gap-2 rounded-sm border px-2 text-left'
            )}
            style={{
              borderColor: color,
              backgroundColor: `${color}1A`,
            }}
          >
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: color }}
            />
            <p className="flex-1 truncate pr-1 text-xs font-medium">
              {task.title}
            </p>
          </div>
        </button>
      </ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuItem onClick={() => onSelectTask?.(task)}>
          View task
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
}

export interface ProjectGanttChartProps {
  tasks: Task[];
  className?: string;
  onTaskSelect?: (task: ProjectGanttTask) => void;
  onTaskMove?: (id: string, startAt: Date, endAt: Date | null) => void;
  onCreateMarker?: (date: Date) => void;
  markers?: GanttMarkerProps[];
  zoom?: number;
  range?: Range;
  /** Changing this puts every bar back on its task's dates. */
  barResetKey?: number;
}

type WbsGroup = {
  name: string;
  progress: number;
  done: number;
  total: number;
  features: GanttFeature[];
};

function buildWbsGroups(
  features: GanttFeature[],
  taskByGanttId: Map<string, ProjectGanttTask>
): WbsGroup[] {
  const map = new Map<string, GanttFeature[]>();
  for (const feature of features) {
    const key = feature.lane || 'General';
    const laneItems = map.get(key) ?? [];
    laneItems.push(feature);
    map.set(key, laneItems);
  }

  const groups: WbsGroup[] = [];
  for (const [name, items] of map.entries()) {
    let sumProgress = 0;
    let done = 0;
    for (const item of items) {
      const task = taskByGanttId.get(item.id);
      if (!task) continue;
      sumProgress += task.progress;
      if (isTaskComplete(task)) done += 1;
    }

    groups.push({
      name,
      done,
      total: items.length,
      progress: items.length > 0 ? Math.round(sumProgress / items.length) : 0,
      features: items.toSorted(
        (a, b) => a.startAt.getTime() - b.startAt.getTime()
      ),
    });
  }

  groups.sort((a, b) => a.name.localeCompare(b.name));
  return groups;
}

export function ProjectGanttChart({
  tasks,
  className,
  onTaskSelect,
  onTaskMove,
  onCreateMarker,
  markers = [],
  zoom = 100,
  range = 'monthly',
}: ProjectGanttChartProps) {
  const normalizedTasks = useMemo(() => markFinishingTasks(tasks), [tasks]);
  const tasksWithDates = normalizedTasks.filter(
    (task) => task.startDate && task.endDate
  );
  const tasksWithoutDatesCount = normalizedTasks.length - tasksWithDates.length;

  const features = useMemo<GanttFeature[]>(() => {
    const items: GanttFeature[] = [];
    for (const task of tasksWithDates) {
      const feature = toGanttFeature(task);
      if (feature) items.push(feature);
    }
    items.sort((a, b) => a.startAt.getTime() - b.startAt.getTime());
    return items;
  }, [tasksWithDates]);

  const laneMap = useMemo(() => {
    const map = new Map<string, GanttFeature[]>();
    for (const feature of features) {
      const key = feature.lane || 'General';
      const laneItems = map.get(key) ?? [];
      laneItems.push(feature);
      map.set(key, laneItems);
    }
    const entries = [...map.entries()];
    entries.sort((a, b) => a[0].localeCompare(b[0]));
    return entries;
  }, [features]);

  const taskByGanttId = useMemo(() => {
    const map = new Map<string, ProjectGanttTask>();
    for (const task of normalizedTasks) {
      map.set(task.ganttId, task);
    }
    return map;
  }, [normalizedTasks]);

  const handleMoveFeature = (id: string, startAt: Date, endAt: Date | null) => {
    onTaskMove?.(id, startAt, endAt);
  };

  if (features.length === 0) {
    return (
      <ChartEmpty className={cn('min-h-56 rounded-lg border', className)}>
        Tasks with scheduled dates will appear here.
      </ChartEmpty>
    );
  }

  return (
    <div className={cn('min-w-0 overflow-hidden rounded-lg border', className)}>
      (
      <div className="bg-muted/30 flex flex-wrap items-center gap-4 border-b px-4 py-2">
        {LEGEND_ITEMS.map((item) => (
          <div
            className="text-muted-foreground flex items-center gap-1.5 text-xs"
            key={item.label}
          >
            <span
              className={cn(
                item.marker ? 'h-3 w-0.5 rounded-none' : 'h-3 w-5 rounded-lg'
              )}
              style={{ backgroundColor: item.color }}
            />
            <span>{item.label}</span>
          </div>
        ))}
        {tasksWithoutDatesCount > 0 && (
          <Badge className="ml-auto" variant="secondary">
            {tasksWithoutDatesCount} without dates
          </Badge>
        )}
      </div>
      <GanttProvider
        className="rounded-none border-0"
        range={range}
        zoom={zoom}
      >
        <GanttSidebar>
          {laneMap.map(([laneName, laneFeatures]) => (
            <div key={laneName}>
              <div
                className="text-muted-foreground w-full truncate p-2.5 text-left text-xs font-medium"
                style={{ height: 'var(--gantt-row-height)' }}
              >
                {laneName}
              </div>
              {laneFeatures.map((feature) => (
                <GanttSidebarItem
                  feature={feature}
                  key={feature.id}
                  onSelectItem={(id) => {
                    const task = taskByGanttId.get(id);
                    if (task) onTaskSelect?.(task);
                  }}
                />
              ))}
            </div>
          ))}
        </GanttSidebar>

        <GanttTimeline>
          <GanttHeader />
          <GanttFeatureList>
            {laneMap.map(([laneName, laneFeatures]) => (
              <GanttFeatureListGroup key={laneName}>
                {laneFeatures.map((feature) => {
                  const task = taskByGanttId.get(feature.id);
                  if (!task) return null;
                  return (
                    <div className="flex" key={feature.id}>
                      <GanttFeatureItem {...feature} onMove={handleMoveFeature}>
                        <FeatureCard onSelectTask={onTaskSelect} task={task} />
                      </GanttFeatureItem>
                    </div>
                  );
                })}
              </GanttFeatureListGroup>
            ))}
          </GanttFeatureList>

          {markers.map((marker) => (
            <GanttMarker
              {...marker}
              className="bg-blue-100 text-blue-900 dark:bg-blue-950 dark:text-blue-200"
              key={marker.id}
            />
          ))}
          <GanttToday className="bg-rose-500 text-white" />
          {onCreateMarker && (
            <GanttCreateMarkerTrigger onCreateMarker={onCreateMarker} />
          )}
        </GanttTimeline>
      </GanttProvider>
      {tasksWithoutDatesCount > 0 && (
        <div className="bg-muted/20 text-muted-foreground border-t px-4 py-2 text-xs">
          {tasksWithoutDatesCount} task(s) have no start/end dates and are not
          shown on the timeline.
        </div>
      )}
    </div>
  );
}

export function WbsGanttChart(props: ProjectGanttChartProps) {
  const {
    tasks,
    className,
    onTaskSelect,
    onTaskMove,
    onCreateMarker,
    markers = [],
    zoom = 100,
    range = 'monthly',
    barResetKey = 0,
  } = props;

  const normalizedTasks = useMemo(() => markFinishingTasks(tasks), [tasks]);
  const tasksWithDates = normalizedTasks.filter(
    (task) => task.startDate && task.endDate
  );
  const tasksWithoutDatesCount = normalizedTasks.length - tasksWithDates.length;

  const features = useMemo<GanttFeature[]>(() => {
    const items: GanttFeature[] = [];
    for (const task of tasksWithDates) {
      const feature = toGanttFeature(task);
      if (feature) items.push(feature);
    }
    items.sort((a, b) => a.startAt.getTime() - b.startAt.getTime());
    return items;
  }, [tasksWithDates]);

  const taskByGanttId = useMemo(() => {
    const map = new Map<string, ProjectGanttTask>();
    for (const task of normalizedTasks) {
      map.set(task.ganttId, task);
    }
    return map;
  }, [normalizedTasks]);

  const groups = useMemo(
    () => buildWbsGroups(features, taskByGanttId),
    [features, taskByGanttId]
  );
  // Groups are open unless closed by hand, so a group that appears later needs
  // no state update during render.
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(
    () => new Set()
  );

  const handleMoveFeature = (id: string, startAt: Date, endAt: Date | null) => {
    onTaskMove?.(id, startAt, endAt);
  };

  const toggleGroup = (groupName: string) => {
    setCollapsedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(groupName)) next.delete(groupName);
      else next.add(groupName);
      return next;
    });
  };

  if (features.length === 0) {
    return (
      <ChartEmpty className={cn('min-h-56 rounded-lg border', className)}>
        Tasks with scheduled dates will appear here.
      </ChartEmpty>
    );
  }

  return (
    <div className={cn('min-w-0 overflow-hidden rounded-lg border', className)}>
      (
      <div className="bg-muted/30 flex flex-wrap items-center gap-4 border-b px-4 py-2">
        {LEGEND_ITEMS.map((item) => (
          <div
            className="text-muted-foreground flex items-center gap-1.5 text-xs"
            key={item.label}
          >
            <span
              className={cn(
                item.marker ? 'h-3 w-0.5 rounded-none' : 'h-3 w-5 rounded-lg'
              )}
              style={{ backgroundColor: item.color }}
            />
            <span>{item.label}</span>
          </div>
        ))}
        <Badge className="ml-auto" variant="secondary">
          {groups.length} WBS group{groups.length === 1 ? '' : 's'}
        </Badge>
      </div>
      <GanttProvider
        className="rounded-none border-0"
        range={range}
        zoom={zoom}
      >
        <GanttSidebar>
          {groups.map((group) => {
            const expanded = !collapsedGroups.has(group.name);
            return (
              <div className="border-border/40 border-b" key={group.name}>
                <button
                  className="flex w-full items-center gap-2 px-2.5 text-left"
                  onClick={() => toggleGroup(group.name)}
                  style={{ height: 'var(--gantt-row-height)' }}
                  type="button"
                >
                  {expanded ? (
                    <ChevronDown className="text-muted-foreground h-4 w-4" />
                  ) : (
                    <ChevronRight className="text-muted-foreground h-4 w-4" />
                  )}
                  <span className="truncate text-xs font-semibold">
                    {group.name}
                  </span>
                  <span className="text-muted-foreground ml-auto text-xs">
                    {group.done}/{group.total} · {group.progress}%
                  </span>
                </button>

                {expanded &&
                  group.features.map((feature) => (
                    <GanttSidebarItem
                      className="pl-7"
                      feature={feature}
                      key={feature.id}
                      onSelectItem={(id) => {
                        const task = taskByGanttId.get(id);
                        if (task) onTaskSelect?.(task);
                      }}
                    />
                  ))}
              </div>
            );
          })}
        </GanttSidebar>

        <GanttTimeline>
          <GanttHeader />
          <GanttFeatureList>
            {groups.map((group) => {
              const expanded = !collapsedGroups.has(group.name);
              return (
                <GanttFeatureListGroup key={group.name}>
                  {expanded &&
                    group.features.map((feature) => {
                      const task = taskByGanttId.get(feature.id);
                      if (!task) return null;
                      return (
                        <div className="flex" key={feature.id}>
                          <GanttFeatureItem
                            {...feature}
                            key={`${feature.startAt.getTime()}-${feature.endAt?.getTime()}-${barResetKey}`}
                            onMove={onTaskMove ? handleMoveFeature : undefined}
                          >
                            <FeatureCard
                              onSelectTask={onTaskSelect}
                              task={task}
                            />
                          </GanttFeatureItem>
                        </div>
                      );
                    })}
                </GanttFeatureListGroup>
              );
            })}
          </GanttFeatureList>

          {markers.map((marker) => (
            <GanttMarker
              {...marker}
              className="bg-blue-100 text-blue-900 dark:bg-blue-950 dark:text-blue-200"
              key={marker.id}
            />
          ))}
          <GanttToday className="bg-rose-500 text-white" />
          {onCreateMarker && (
            <GanttCreateMarkerTrigger onCreateMarker={onCreateMarker} />
          )}
        </GanttTimeline>
      </GanttProvider>
      {tasksWithoutDatesCount > 0 && (
        <div className="bg-muted/20 text-muted-foreground border-t px-4 py-2 text-xs">
          {tasksWithoutDatesCount} task(s) have no start/end dates and are not
          shown on the timeline.
        </div>
      )}
    </div>
  );
}

export type { GanttMarkerProps, Range } from '@/components/kibo-ui/gantt';
