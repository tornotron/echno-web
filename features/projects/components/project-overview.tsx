'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { FolderKanban, ListTodo, AlertCircle } from 'lucide-react';
import { Card } from '@/components/shadcn/card';
import {
  ProjectStatus,
  getProjectStatusLabel,
} from '@tornotron/echno-core/project/types';
import type {
  Project,
  ProjectStats,
} from '@tornotron/echno-core/project/types';
import { cn } from '@/lib/utils/index';
import { routes } from '@/nav';
import { ActionRibbon } from '@/components/shared/action-ribbon';
import { BreakdownCard } from '@/components/shared/breakdown-card';
import { scheduleNote } from '../lib/project-schedule';
import { wholePercent } from '../lib/progress-format';

interface ProjectOverviewProps {
  projects: Project[];
  /** The server's figures; undefined while they load or when they failed. */
  stats?: ProjectStats;
  statsFailed?: boolean;
}

const STATUS_COLORS: Record<ProjectStatus, string> = {
  [ProjectStatus.open]: 'var(--chart-positive)',
  [ProjectStatus.closed]: 'var(--chart-3)',
  [ProjectStatus.upcoming]: 'var(--chart-1)',
  [ProjectStatus.approved]: 'var(--chart-4)',
  [ProjectStatus.completed]: 'var(--chart-5)',
  [ProjectStatus.onHold]: 'var(--chart-caution)',
  [ProjectStatus.cancelled]: 'var(--chart-neutral)',
  [ProjectStatus.dropped]: 'var(--chart-2)',
};

const QUICK_ACTIONS = [
  {
    icon: FolderKanban,
    label: 'All Projects',
    href: routes.projects.allProjects.href,
  },
  {
    icon: ListTodo,
    label: 'All Tasks',
    href: routes.projects.allTasks,
  },
  {
    icon: AlertCircle,
    label: 'All Issues',
    href: routes.projects.allIssues,
  },
];

export function ProjectOverview({
  projects,
  stats,
  statsFailed = false,
}: ProjectOverviewProps) {
  const [now] = useState(() => new Date());

  const upcomingDeadlines = useMemo(() => {
    const activeStatuses = new Set([
      ProjectStatus.open,
      ProjectStatus.upcoming,
      ProjectStatus.onHold,
    ]);
    return [...projects]
      .filter((p) => p.endDate && activeStatuses.has(p.status))
      .toSorted((a, b) => {
        const da = a.endDate!.getTime() - now.getTime();
        const db = b.endDate!.getTime() - now.getTime();
        // Overdue projects first (negative ms, sort by least negative = closest to now)
        if (da < 0 && db < 0) return db - da;
        // Overdue before upcoming
        if (da < 0) return -1;
        if (db < 0) return 1;
        // Soonest first
        return da - db;
      })
      .slice(0, 4);
  }, [projects, now]);

  return (
    <div className="space-y-4">
      <ActionRibbon label="Go to" actions={QUICK_ACTIONS} />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {stats ? (
          <BreakdownCard
            title="Projects by status"
            total={stats.total}
            unit={`projects, ${stats.byStatus[ProjectStatus.open] ?? 0} active`}
            href={routes.projects.allProjects.href}
            parts={Object.values(ProjectStatus)
              .map((status) => ({
                label: getProjectStatusLabel(status),
                count: stats.byStatus[status] ?? 0,
                color: STATUS_COLORS[status],
              }))
              .filter((part) => part.count > 0)}
          />
        ) : (
          <Card
            role="status"
            className="text-muted-foreground items-center justify-center p-5 text-sm"
          >
            {statsFailed ? 'Project figures could not load' : 'Loading figures'}
          </Card>
        )}
        <Card className="gap-0 p-5">
          <h2 className="text-sm font-semibold">Upcoming deadlines</h2>
          {upcomingDeadlines.length === 0 ? (
            <p className="text-muted-foreground mt-3 text-sm">
              No deadlines set
            </p>
          ) : (
            <ul className="mt-3 divide-y">
              {upcomingDeadlines.map((project) => {
                const note = scheduleNote(project, now);
                return (
                  <li key={project.id}>
                    <Link
                      href={routes.projects.allProjects.detail(project.id).href}
                      className="group flex items-center gap-3 py-2.5 text-sm"
                    >
                      <span className="group-hover:text-primary min-w-0 flex-1 truncate font-medium">
                        {project.projectName}
                      </span>
                      <span className="text-muted-foreground tabular-nums">
                        {wholePercent(project.progress)}% done
                      </span>
                      <span
                        className={cn(
                          'w-28 shrink-0 text-right tabular-nums',
                          note?.late && 'text-destructive font-medium'
                        )}
                      >
                        {note?.text}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
