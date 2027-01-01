'use client';

import { isTaskComplete } from '@/lib/tasks/is-task-complete';
import { TrendingUp } from 'lucide-react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/shadcn/card';
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  EmptyDescription,
} from '@/components/shadcn/empty';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import {
  addMonths,
  format,
  differenceInDays,
  isAfter,
  startOfMonth,
} from 'date-fns';
import type { Project } from '@tornotron/echno-core/project/types';

export function generateSCurveData(project: Project) {
  if (!project.startDate || !project.endDate) return [];
  const tasks = project.tasks ?? [];
  const projectStart = project.startDate;
  const projectEnd = project.endDate;
  const totalDuration = differenceInDays(projectEnd, projectStart);
  if (totalDuration <= 0) return [];

  const today = new Date();
  const points: {
    date: string;
    planned: number;
    actual: number | null;
    forecast: number | null;
  }[] = [];
  let cursor = startOfMonth(projectStart);
  const endCursor = addMonths(startOfMonth(projectEnd), 1);

  while (!isAfter(cursor, endCursor)) {
    const elapsed = differenceInDays(cursor, projectStart);
    const t = Math.max(0, Math.min(1, elapsed / totalDuration));
    // S-shaped cubic ease-in-out
    const planned = Math.round(
      (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2) * 100
    );

    let actual: number | null = null;
    if (!isAfter(cursor, today)) {
      const countedByDate = (task: (typeof tasks)[number]) =>
        isTaskComplete(task) &&
        !!task.endDate &&
        !isAfter(task.endDate, cursor);
      const completedByDate = tasks.filter((t) => countedByDate(t)).length;
      let partialProgress = 0;
      for (const t of tasks) {
        if (countedByDate(t) || !t.startDate || !t.endDate) continue;
        if (isAfter(t.startDate, cursor)) continue;
        partialProgress += isTaskComplete(t) ? 100 : t.progress;
      }
      actual =
        tasks.length > 0
          ? Math.round(
              Math.min(
                100,
                (completedByDate / tasks.length) * 100 +
                  partialProgress / tasks.length
              )
            )
          : 0;
    }

    let forecast: number | null = null;
    if (
      isAfter(cursor, today) ||
      Math.abs(differenceInDays(cursor, today)) <= 15
    ) {
      const currentActual =
        tasks.length > 0
          ? Math.round(
              tasks.reduce(
                (s, t) => s + (isTaskComplete(t) ? 100 : t.progress),
                0
              ) / tasks.length
            )
          : 0;
      const daysFromNow = differenceInDays(cursor, today);
      const daysToEnd = differenceInDays(projectEnd, today);
      forecast =
        daysToEnd > 0
          ? Math.round(
              currentActual +
                (100 - currentActual) *
                  Math.max(0, Math.min(1, daysFromNow / daysToEnd))
            )
          : currentActual;
    }

    points.push({ date: format(cursor, 'MMM yy'), planned, actual, forecast });
    cursor = addMonths(cursor, 1);
  }
  return points;
}

function CustomTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { name: string; value: number; color: string }[];
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-zinc-200 bg-white px-3 py-2 shadow-lg dark:border-zinc-700 dark:bg-zinc-900">
      <p className="mb-1 text-xs font-semibold text-zinc-500">{label}</p>
      {payload.map((p) => (
        <p key={p.name} className="text-xs" style={{ color: p.color }}>
          {p.name === 'planned'
            ? 'Planned'
            : p.name === 'actual'
              ? 'Actual'
              : 'Forecast'}
          : {p.value}%
        </p>
      ))}
    </div>
  );
}

interface SCurveTabProps {
  project: Project;
}

export function SCurveTab({ project }: SCurveTabProps) {
  const tasks = project.tasks ?? [];
  const chartData = generateSCurveData(project);
  const today = new Date();
  const todayLabel = format(today, 'MMM yy');
  const avgProgress =
    tasks.length > 0
      ? Math.round(tasks.reduce((s, t) => s + t.progress, 0) / tasks.length)
      : 0;
  const completedCount = tasks.filter((t) => isTaskComplete(t)).length;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          {
            label: 'Overall Progress',
            value: `${Math.round(project.progress)}%`,
            color: 'blue',
          },
          {
            label: 'Avg Task Progress',
            value: `${avgProgress}%`,
            color: 'blue',
          },
          {
            label: 'Completed Tasks',
            value: `${completedCount}/${tasks.length}`,
            color: 'green',
          },
          {
            label: 'Days Remaining',
            value: project.endDate
              ? `${Math.max(0, differenceInDays(project.endDate, today))}d`
              : '—',
            color: 'zinc',
          },
        ].map((k) => (
          <Card key={k.label}>
            <CardContent>
              <p className="text-xs text-zinc-500">{k.label}</p>
              <p
                className={`text-xl font-bold ${k.color === 'blue' ? 'text-blue-600 dark:text-blue-400' : k.color === 'green' ? 'text-green-600 dark:text-green-400' : 'text-zinc-900 dark:text-zinc-100'}`}
              >
                {k.value}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {chartData.length === 0 ? (
        <Card>
          <CardContent>
            <Empty variant="inline">
              <EmptyMedia variant="icon">
                <TrendingUp className="size-6" />
              </EmptyMedia>
              <EmptyHeader>
                <EmptyTitle>No S-Curve Data</EmptyTitle>
                <EmptyDescription>
                  Set a project start and end date to generate the S-Curve.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-semibold">
              Progress Curve — Planned vs Actual vs Forecast
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={360}>
              <AreaChart
                data={chartData}
                margin={{ top: 10, right: 20, left: 0, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="gPlanned" x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="5%"
                      stopColor="var(--chart-1)"
                      stopOpacity={0.15}
                    />
                    <stop
                      offset="95%"
                      stopColor="var(--chart-1)"
                      stopOpacity={0}
                    />
                  </linearGradient>
                  <linearGradient id="gActual" x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="5%"
                      stopColor="var(--chart-positive)"
                      stopOpacity={0.2}
                    />
                    <stop
                      offset="95%"
                      stopColor="var(--chart-positive)"
                      stopOpacity={0}
                    />
                  </linearGradient>
                  <linearGradient id="gForecast" x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="5%"
                      stopColor="var(--chart-caution)"
                      stopOpacity={0.1}
                    />
                    <stop
                      offset="95%"
                      stopColor="var(--chart-caution)"
                      stopOpacity={0}
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 11 }}
                  stroke="var(--chart-neutral)"
                />
                <YAxis
                  domain={[0, 100]}
                  tickFormatter={(v) => `${v}%`}
                  tick={{ fontSize: 11 }}
                  stroke="var(--chart-neutral)"
                />
                <Tooltip content={<CustomTooltip />} />
                <Legend
                  wrapperStyle={{ fontSize: 12 }}
                  formatter={(v) =>
                    v === 'planned'
                      ? 'Planned'
                      : v === 'actual'
                        ? 'Actual'
                        : 'Forecast'
                  }
                />
                <ReferenceLine
                  x={todayLabel}
                  stroke="var(--chart-negative)"
                  strokeDasharray="4 3"
                  label={{
                    value: 'Today',
                    position: 'insideTopRight',
                    fontSize: 10,
                    fill: 'var(--chart-negative)',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="planned"
                  stroke="var(--chart-1)"
                  strokeWidth={2}
                  fill="url(#gPlanned)"
                  connectNulls
                  dot={false}
                />
                <Area
                  type="monotone"
                  dataKey="actual"
                  stroke="var(--chart-positive)"
                  strokeWidth={2.5}
                  fill="url(#gActual)"
                  connectNulls
                  dot={false}
                />
                <Area
                  type="monotone"
                  dataKey="forecast"
                  stroke="var(--chart-caution)"
                  strokeWidth={1.5}
                  strokeDasharray="5 4"
                  fill="url(#gForecast)"
                  connectNulls
                  dot={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
