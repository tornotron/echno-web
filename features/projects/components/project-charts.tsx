'use client';

import { useMemo, useState } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid } from 'recharts';
import {
  ChartCard,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
  CHART_PALETTE,
  type ChartConfig,
} from '@/components/shadcn/chart';
import { MeterList, type MeterRow } from '@/components/shared/meter-list';
import { routes } from '@/nav';
import { Button } from '@/components/shadcn/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/shadcn/select';
import { cn } from '@/lib/utils/index';
import { ProjectStatus } from '@tornotron/echno-core/project/types';
import { useProjectActivity } from '@tornotron/echno-core/project/hooks';
import type {
  Project,
  ProjectActivity,
  ProjectStats,
} from '@tornotron/echno-core/project/types';
import { wholePercent } from '../lib/progress-format';

// ─── Constants ────────────────────────────────────────────────────────────────

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

type Period = 'month' | 'year';

const PERIODS: { label: string; value: Period }[] = [
  { label: 'Month', value: 'month' },
  { label: 'Year', value: 'year' },
];

const ACTIVITY_CONFIG: ChartConfig = {
  started: { label: 'Started', color: CHART_PALETTE[0] },
  completed: { label: 'Completed', color: CHART_PALETTE[2] },
};

// ─── Period helpers ───────────────────────────────────────────────────────────

function getAvailableMonths(year: number): { value: number; label: string }[] {
  const now = new Date();
  const maxMonth = year === now.getFullYear() ? now.getMonth() : 11;
  return Array.from({ length: maxMonth + 1 }, (_, i) => ({
    value: i,
    label: `${MONTHS[i]} ${year}`,
  }));
}

// ─── Data builders ────────────────────────────────────────────────────────────

/**
 * The server's buckets labelled for the axis. A year shows only the months
 * that have ended.
 */
function activityTimeline(activity: ProjectActivity | undefined) {
  if (!activity) return [];
  const now = new Date();
  const buckets =
    activity.month === null
      ? activity.buckets.filter(
          (b) => new Date(activity.year, b.number, 0, 23, 59, 59, 999) <= now
        )
      : activity.buckets;
  return buckets.map((b) => ({
    month: activity.month === null ? MONTHS[b.number - 1] : `Wk ${b.number}`,
    started: b.started,
    completed: b.completed,
  }));
}

function progressRows(projects: Project[]): MeterRow[] {
  return projects
    .filter((p) => p.tasks.length > 0 || p.progress > 0)
    .toSorted((a, b) => b.progress - a.progress)
    .slice(0, 6)
    .map((p) => ({
      key: p.id,
      label: p.projectName,
      percent: p.progress,
      value: `${wholePercent(p.progress)}%`,
      href: routes.projects.allProjects.detail(p.id).href,
    }));
}

function healthFigures(stats: ProjectStats | undefined) {
  if (!stats || stats.total === 0) return [];
  const share = (part: number | undefined, whole: number | undefined) =>
    whole ? Math.round(((part ?? 0) / whole) * 100) : 0;

  return [
    { metric: 'Progress', value: wholePercent(stats.averageProgress ?? 0) },
    { metric: 'Tasks Done', value: Math.round(stats.taskCompletion ?? 0) },
    {
      metric: 'Active',
      value: share(stats.byStatus[ProjectStatus.open], stats.total),
    },
    { metric: 'On Track', value: share(stats.endingLater, stats.withEndDate) },
    { metric: 'Staffed', value: share(stats.teams, stats.total) },
  ];
}

/** The projects with the most going on, by tasks and people together. */
function sizeRows(projects: Project[]): MeterRow[] {
  const sized = projects
    .map((p) => ({ p, size: p.tasks.length + p.members.length }))
    .toSorted((a, b) => b.size - a.size)
    .slice(0, 6);
  const largest = sized[0]?.size || 1;
  return sized.map(({ p, size }) => ({
    key: p.id,
    label: p.projectName,
    percent: (size / largest) * 100,
    value: `${p.tasks.length} tasks · ${p.members.length} people`,
    href: routes.projects.allProjects.detail(p.id).href,
  }));
}

// ─── Component ────────────────────────────────────────────────────────────────

interface ProjectChartsProps {
  projects: Project[];
  /** The server's figures; undefined while they load or when they failed. */
  stats?: ProjectStats;
  statsFailed?: boolean;
}

/** What a chart drawn from a server read says when it has no data to draw. */
function figuresNote(failed: boolean, pending: boolean) {
  return (
    <p role="status" className="text-muted-foreground text-xs">
      {failed ? 'Could not load' : pending ? 'Loading figures' : 'No data'}
    </p>
  );
}

export function ProjectCharts({
  projects = [],
  stats,
  statsFailed = false,
}: ProjectChartsProps) {
  const [period, setPeriod] = useState<Period>('year');
  const [year, setYear] = useState<number>(() => {
    // A year shows its finished months, so in January the last one is fuller.
    const now = new Date();
    return now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
  });
  const [month, setMonth] = useState<number>(() => new Date().getMonth());

  const activity = useProjectActivity(
    period === 'month' ? { year, month: month + 1 } : { year }
  );
  const availableYears = activity.data?.years ?? [year];
  const availableMonths = useMemo(() => getAvailableMonths(year), [year]);

  const activityData = useMemo(
    () => activityTimeline(activity.data),
    [activity.data]
  );
  const progress = useMemo(() => progressRows(projects), [projects]);
  const size = useMemo(() => sizeRows(projects), [projects]);
  const health = useMemo(
    () =>
      healthFigures(stats).map(({ metric, value }) => ({
        key: metric,
        label: metric,
        percent: value,
        value: `${value}%`,
      })),
    [stats]
  );

  const activityHeaderAction = (
    <div className="flex shrink-0 items-center gap-2">
      {period === 'month' ? (
        <Select
          value={String(month)}
          onValueChange={(v) => setMonth(Number(v))}
        >
          <SelectTrigger className="h-7 w-28 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {availableMonths.map((m) => (
              <SelectItem
                key={m.value}
                value={String(m.value)}
                className="text-xs"
              >
                {m.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : (
        <Select value={String(year)} onValueChange={(v) => setYear(Number(v))}>
          <SelectTrigger className="h-7 w-20 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {availableYears.map((y) => (
              <SelectItem key={y} value={String(y)} className="text-xs">
                {y}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
      <div className="flex shrink-0 overflow-hidden rounded-lg border">
        {PERIODS.map((p) => (
          <Button
            key={p.value}
            variant="ghost"
            size="xs"
            onClick={() => setPeriod(p.value)}
            className={cn(
              'rounded-none px-2.5 text-xs',
              period === p.value &&
                'bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground'
            )}
          >
            {p.label}
          </Button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Row 1 — Activity Timeline (2/3) + Project Progress (1/3) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <ChartCard
          title="Activity Timeline"
          description={
            period === 'month'
              ? `Projects started and completed — ${MONTHS[month]} ${year}`
              : `Projects started and completed — ${year}`
          }
          config={ACTIVITY_CONFIG}
          headerAction={activityHeaderAction}
          className="lg:col-span-2"
          isEmpty={!activity.data}
          emptyContent={figuresNote(activity.isError, activity.isPending)}
        >
          <AreaChart data={activityData} margin={{ left: -8, right: 8 }}>
            <defs>
              <linearGradient id="fillStarted" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="5%"
                  stopColor={CHART_PALETTE[0]}
                  stopOpacity={0.4}
                />
                <stop
                  offset="95%"
                  stopColor={CHART_PALETTE[0]}
                  stopOpacity={0.05}
                />
              </linearGradient>
              <linearGradient id="fillCompleted" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="5%"
                  stopColor={CHART_PALETTE[2]}
                  stopOpacity={0.4}
                />
                <stop
                  offset="95%"
                  stopColor={CHART_PALETTE[2]}
                  stopOpacity={0.05}
                />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis
              dataKey="month"
              tick={{ fontSize: 11 }}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              tick={{ fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              allowDecimals={false}
            />
            <ChartTooltip
              cursor={false}
              content={<ChartTooltipContent hideLabel />}
            />
            <ChartLegend content={<ChartLegendContent />} />
            <Area
              type="monotone"
              dataKey="started"
              stroke={CHART_PALETTE[0]}
              strokeWidth={2}
              fill="url(#fillStarted)"
              dot={false}
              activeDot={{ r: 3 }}
            />
            <Area
              type="monotone"
              dataKey="completed"
              stroke={CHART_PALETTE[2]}
              strokeWidth={2}
              fill="url(#fillCompleted)"
              dot={false}
              activeDot={{ r: 3 }}
            />
          </AreaChart>
        </ChartCard>

        <MeterList
          title="Project progress"
          description="The six furthest along"
          rows={progress}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <MeterList
          title="Portfolio health"
          description="Averages and shares across all projects"
          rows={health}
          empty={figuresNote(statsFailed, !stats)}
        />
        <MeterList
          title="Largest projects"
          description="By tasks and people"
          rows={size}
        />
      </div>
    </div>
  );
}
