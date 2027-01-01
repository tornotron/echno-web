'use client';

/**
 * The Home dashboard. Every figure on it comes from the organization's own
 * records: the headline counts and the project and task/issue figures (counted
 * by the server; the short lists under them come from the lists the app
 * already loads), and the finance, leave
 * and inventory sections (from their backend reports, for the roles those
 * reports admit). A widget with nothing to show renders an empty state.
 *
 * Widgets with no backend source at all (attendance trends, budget usage by
 * department, equipment utilization, contractor performance and the like)
 * are left off rather than drawn from sample data; see echno-web #487.
 */
import { useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowRight,
  Building,
  CheckCircle2,
  ClipboardList,
  Clock,
  FolderKanban,
  IndianRupee,
  ListTodo,
  MessageSquare,
  Package,
  PauseCircle,
  TriangleAlert,
  UserCheck,
  Users,
  CalendarDays,
  Activity,
  Percent,
} from 'lucide-react';
import { PageSkeleton } from '@/components/common/page-skeleton';
import { Button } from '@/components/shadcn/button';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/shadcn/tabs';
import { useEmployeeLookup } from '@tornotron/echno-core/employee/hooks';
import {
  useProjectStats,
  useProjects,
} from '@tornotron/echno-core/project/hooks';
import { useTaskStats, useTasks } from '@tornotron/echno-core/task/hooks';
import { useIssueStats, useIssues } from '@tornotron/echno-core/issue/hooks';
import {
  ProjectStatus,
  getProjectStatusLabel,
} from '@tornotron/echno-core/project/types';
import { routes } from '@/nav';
import { useCan } from '@/hooks/use-can';
import {
  FINANCE_REPORTS_ACCESS,
  LEAVE_ORG_READ_ACCESS,
  MATERIALS_READ_ACCESS,
} from '@/nav/access/roles';
import { formatDateMedium } from '@/lib/utils/date-utils';
import {
  itemsNeedingAttention,
  openIssuesByPriority,
  projectStatusBreakdown,
  recentProjects,
  taskIssueMetrics,
  tasksByStatus,
} from '../lib/dashboard-metrics';
import {
  BreakdownBars,
  HeadlineMetric,
  MetricTile,
  WidgetCard,
  QueryState,
  WidgetEmpty,
} from './dashboard-widgets';
import {
  FinanceSection,
  IncomeStatCard,
  InventorySection,
  LeaveSection,
} from './gated-sections';

type TabKey = 'projects' | 'work' | 'finance' | 'people' | 'inventory';

const PROJECT_STATUS_BADGE: Partial<Record<ProjectStatus, string>> = {
  [ProjectStatus.open]:
    'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  [ProjectStatus.approved]:
    'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  [ProjectStatus.upcoming]: 'bg-accent text-accent-foreground',
  [ProjectStatus.onHold]:
    'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
};

export function HomeDashboard() {
  const employeesQuery = useEmployeeLookup();
  const projectsQuery = useProjects();
  const tasksQuery = useTasks();
  const issuesQuery = useIssues();
  // The headline figures are counted on the server over everything the
  // caller can see. The lists above are capped reads, so a count of their
  // rows stopped at the cap.
  const projectStatsQuery = useProjectStats();
  const taskStatsQuery = useTaskStats();
  const issueStatsQuery = useIssueStats();
  const projectFigures = projectStatsQuery.data;
  const employees = employeesQuery.data ?? [];
  const projects = projectsQuery.data ?? [];
  const tasks = tasksQuery.data ?? [];
  const issues = issuesQuery.data ?? [];

  const financeAccess = useCan(FINANCE_REPORTS_ACCESS);
  const leaveAccess = useCan(LEAVE_ORG_READ_ACCESS);
  const storesAccess = useCan(MATERIALS_READ_ACCESS);
  const finance = financeAccess.allowed;
  const leave = leaveAccess.allowed;
  const stores = storesAccess.allowed;

  const [tab, setTab] = useState<TabKey>('projects');

  const taskFigures = taskStatsQuery.data;
  const issueFigures = issueStatsQuery.data;
  const activeTasks = taskFigures?.active ?? 0;
  const openIssues = issueStatsQuery.data?.open ?? 0;
  const counts = {
    active: projectFigures?.active ?? 0,
    upcoming: projectFigures?.byStatus[ProjectStatus.upcoming] ?? 0,
    onHold: projectFigures?.byStatus[ProjectStatus.onHold] ?? 0,
    completed: projectFigures?.completed ?? 0,
  };
  const statusBreakdown = projectStatusBreakdown(
    projectFigures?.byStatus ?? {}
  );
  const latestProjects = recentProjects(projects);
  const taskBreakdown = tasksByStatus(taskFigures?.byStatus ?? {});
  const priorityBreakdown = openIssuesByPriority(
    issueFigures?.openByPriority ?? {}
  );
  const attention = itemsNeedingAttention(tasks, issues);
  const metrics =
    taskFigures && issueFigures
      ? taskIssueMetrics(taskFigures, issueFigures)
      : undefined;

  const tabs: { key: TabKey; label: string; icon: typeof Users }[] = [
    { key: 'projects', label: 'Projects', icon: Building },
    { key: 'work', label: 'Tasks & Issues', icon: ClipboardList },
    ...(finance
      ? [{ key: 'finance' as const, label: 'Finance', icon: IndianRupee }]
      : []),
    ...(leave
      ? [{ key: 'people' as const, label: 'Leave', icon: CalendarDays }]
      : []),
    ...(stores
      ? [{ key: 'inventory' as const, label: 'Inventory', icon: Package }]
      : []),
  ];
  const activeTab = tabs.some((t) => t.key === tab) ? tab : 'projects';

  // The finance card, the extra tabs and their sections depend on the
  // caller's access. Drawing the page before that is known laid it out for
  // four cards and two tabs, then grew it once the answer came back.
  if (
    financeAccess.isLoading ||
    leaveAccess.isLoading ||
    storesAccess.isLoading
  ) {
    return <PageSkeleton variant="dashboard" withHeader={false} />;
  }

  return (
    <div className="space-y-5 sm:space-y-7">
      <nav
        aria-label="Quick actions"
        className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:hidden"
      >
        {[
          {
            label: 'Attendance',
            icon: UserCheck,
            href: routes.attendance.href,
          },
          {
            label: 'Projects',
            icon: FolderKanban,
            href: routes.projects.href,
          },
          {
            label: 'Tasks',
            icon: ListTodo,
            href: routes.projects.allTasks,
          },
          {
            label: 'Chat',
            icon: MessageSquare,
            href: routes.chat.href,
          },
        ].map(({ label, icon: Icon, href }) => (
          <Link
            key={label}
            href={href}
            className="bg-card text-card-foreground hover:bg-accent hover:text-accent-foreground focus-visible:outline-ring flex min-h-11 items-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium shadow-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <Icon aria-hidden="true" className="text-primary size-4 shrink-0" />
            {label}
          </Link>
        ))}
      </nav>

      <section
        aria-label="Organization overview"
        className={`grid grid-cols-2 gap-2.5 sm:gap-4 ${finance ? 'xl:grid-cols-5' : 'lg:grid-cols-4'}`}
      >
        <HeadlineMetric
          label="Projects"
          loading={projectStatsQuery.isLoading}
          failed={projectStatsQuery.isError}
          icon={FolderKanban}
          value={projectFigures?.total ?? 0}
          note={
            <>
              <span className="text-card-foreground font-medium tabular-nums">
                {counts.active}
              </span>{' '}
              active
            </>
          }
        />
        <HeadlineMetric
          label="Employees"
          loading={employeesQuery.isLoading}
          failed={employeesQuery.isError}
          icon={Users}
          value={employees.length}
          note={
            <>
              <span className="text-card-foreground font-medium tabular-nums">
                {employees.filter((e) => e.status === 'active').length}
              </span>{' '}
              active
            </>
          }
        />
        <HeadlineMetric
          label="Tasks"
          loading={taskStatsQuery.isLoading}
          failed={taskStatsQuery.isError}
          icon={ClipboardList}
          value={activeTasks}
          note="active tasks"
        />
        <HeadlineMetric
          tone={openIssues > 0 ? 'alert' : 'plain'}
          label="Open issues"
          loading={issueStatsQuery.isLoading}
          failed={issueStatsQuery.isError}
          icon={TriangleAlert}
          value={openIssues}
          note="require attention"
        />
        {finance ? <IncomeStatCard /> : null}
      </section>

      <Tabs
        value={activeTab}
        onValueChange={(value: string) => setTab(value as TabKey)}
        className="gap-4"
      >
        <div className="max-w-full overflow-x-auto border-b">
          <TabsList
            variant="line"
            aria-label="Dashboard sections"
            className="min-h-11 min-w-full justify-start gap-1 px-0 py-1"
          >
            {tabs.map(({ key, label, icon: Icon }) => (
              <TabsTrigger
                key={key}
                value={key}
                className="data-[state=active]:after:bg-primary flex-none shrink-0 group-data-[variant=line]/tabs-list:px-3 group-data-[variant=line]/tabs-list:py-2"
              >
                <Icon aria-hidden="true" className="size-4" />
                <span>{label}</span>
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        <TabsContent value="projects">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
            <WidgetCard
              title="Recent projects"
              description="Most recently created"
              action={
                <Button variant="ghost" size="sm" asChild>
                  <Link href={routes.projects.allProjects.href}>
                    View all <ArrowRight className="ml-1 h-4 w-4" />
                  </Link>
                </Button>
              }
            >
              <QueryState
                loading={projectsQuery.isLoading}
                error={projectsQuery.isError}
                what="projects"
              >
                {latestProjects.length > 0 ? (
                  <ul className="divide-border divide-y">
                    {latestProjects.map((project) => {
                      const progress = Math.min(
                        Math.max(Math.round(project.progress || 0), 0),
                        100
                      );
                      return (
                        <li key={project.id}>
                          <Link
                            href={
                              routes.projects.allProjects.detail(project.id)
                                .href
                            }
                            className="hover:bg-accent hover:text-accent-foreground focus-visible:outline-ring block rounded-lg p-3 transition-colors focus-visible:outline-2"
                          >
                            <div className="mb-2.5 flex items-start justify-between gap-3">
                              <div className="min-w-0 flex-1">
                                <div className="mb-1 flex flex-wrap items-center gap-2">
                                  <h3 className="min-w-0 text-sm font-semibold break-words sm:text-base">
                                    {project.projectName}
                                  </h3>
                                  <span
                                    className={`rounded px-2 py-0.5 text-xs font-medium ${
                                      PROJECT_STATUS_BADGE[project.status] ??
                                      'bg-muted text-muted-foreground'
                                    }`}
                                  >
                                    {getProjectStatusLabel(project.status)}
                                  </span>
                                </div>
                                <p className="text-muted-foreground text-xs sm:text-sm">
                                  {[project.projectCity, project.projectState]
                                    .filter(Boolean)
                                    .join(', ') || project.projectAddress}
                                </p>
                              </div>
                              <div className="shrink-0 text-right">
                                <div className="text-lg leading-none font-semibold tabular-nums">
                                  {progress}%
                                </div>
                                <div className="text-muted-foreground text-xs">
                                  complete
                                </div>
                              </div>
                            </div>
                            <div
                              aria-hidden="true"
                              className="bg-muted shadow-well h-2.5 w-full overflow-hidden rounded-full"
                            >
                              <div
                                className="bg-primary h-full rounded-full"
                                style={{ width: `${progress}%` }}
                              />
                            </div>
                            <div className="text-muted-foreground mt-2 flex justify-between gap-2 text-xs">
                              <span>
                                {formatDateMedium(
                                  project.startDate,
                                  'No start date'
                                )}
                              </span>
                              <span>
                                {formatDateMedium(
                                  project.endDate,
                                  'No end date'
                                )}
                              </span>
                            </div>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <WidgetEmpty
                    icon={FolderKanban}
                    title="No projects yet"
                    description="Your newest projects will be listed here."
                  />
                )}
              </QueryState>
            </WidgetCard>

            <WidgetCard
              title="Projects by status"
              description="Every project in the organization"
            >
              <QueryState
                loading={projectStatsQuery.isLoading}
                error={projectStatsQuery.isError}
                what="projects"
              >
                {statusBreakdown.length > 0 ? (
                  <BreakdownBars items={statusBreakdown} />
                ) : (
                  <WidgetEmpty
                    icon={FolderKanban}
                    title="No projects yet"
                    description="Create a project to start tracking its status here."
                  />
                )}
              </QueryState>
            </WidgetCard>

            <WidgetCard title="Project stages" className="lg:col-span-2">
              <QueryState
                loading={projectStatsQuery.isLoading}
                error={projectStatsQuery.isError}
                what="projects"
              >
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <MetricTile
                    icon={CheckCircle2}
                    label="Active"
                    value={counts.active}
                  />
                  <MetricTile
                    icon={Clock}
                    label="Upcoming"
                    value={counts.upcoming}
                  />
                  <MetricTile
                    icon={PauseCircle}
                    label="On hold"
                    value={counts.onHold}
                  />
                  <MetricTile
                    icon={Building}
                    label="Completed or closed"
                    value={counts.completed}
                  />
                </div>
              </QueryState>
            </WidgetCard>
          </div>
        </TabsContent>

        <TabsContent value="work" className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <WidgetCard
              title="Tasks by status"
              description="Every task in the organization"
            >
              <QueryState
                loading={taskStatsQuery.isLoading}
                error={taskStatsQuery.isError}
                what="tasks"
              >
                {taskBreakdown.length > 0 ? (
                  <BreakdownBars items={taskBreakdown} />
                ) : (
                  <WidgetEmpty
                    icon={ListTodo}
                    title="No tasks yet"
                    description="Tasks added to projects are counted here by status."
                  />
                )}
              </QueryState>
            </WidgetCard>

            <WidgetCard
              title="Open issues by priority"
              description="Issues not yet resolved"
            >
              <QueryState
                loading={issueStatsQuery.isLoading}
                error={
                  issueStatsQuery.isError ||
                  // Never drawn as "no open issues" when the counts are absent.
                  (!!issueFigures && !issueFigures.openByPriority)
                }
                what="issues"
              >
                {priorityBreakdown.length > 0 ? (
                  <BreakdownBars items={priorityBreakdown} />
                ) : (
                  <WidgetEmpty
                    icon={TriangleAlert}
                    title="No open issues"
                    description="Open issues are grouped here by priority."
                  />
                )}
              </QueryState>
            </WidgetCard>

            <WidgetCard
              title="Needs attention"
              description="Overdue tasks and open high-priority issues"
            >
              <QueryState
                loading={tasksQuery.isLoading || issuesQuery.isLoading}
                error={tasksQuery.isError || issuesQuery.isError}
                what="tasks and issues"
              >
                {attention.length > 0 ? (
                  <ul className="divide-border divide-y">
                    {attention.map((item) => (
                      <li
                        key={`${item.kind}-${item.id}`}
                        className="flex items-center justify-between gap-2 py-3 first:pt-0 last:pb-0"
                      >
                        <div className="min-w-0">
                          <p className="text-card-foreground truncate text-sm font-medium">
                            {item.title}
                          </p>
                          <p className="text-muted-foreground text-xs">
                            {item.reason}
                          </p>
                        </div>
                        {item.kind === 'task' ? (
                          <ListTodo
                            aria-hidden="true"
                            className="text-primary size-4 shrink-0"
                          />
                        ) : (
                          <AlertCircle
                            aria-hidden="true"
                            className="text-destructive size-4 shrink-0"
                          />
                        )}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <WidgetEmpty
                    icon={CheckCircle2}
                    title="Nothing needs attention"
                    description="Overdue tasks and high-priority issues will appear here."
                  />
                )}
              </QueryState>
            </WidgetCard>

            <WidgetCard
              title="Task and issue metrics"
              description="Across all projects"
            >
              <QueryState
                loading={taskStatsQuery.isLoading || issueStatsQuery.isLoading}
                error={taskStatsQuery.isError || issueStatsQuery.isError}
                what="tasks and issues"
              >
                <div className="grid grid-cols-2 gap-4">
                  <MetricTile
                    icon={CheckCircle2}
                    label="Tasks completed"
                    value={metrics?.completedTasks ?? 0}
                  />
                  <MetricTile
                    icon={Activity}
                    label="Tasks ongoing"
                    value={metrics?.ongoingTasks ?? 0}
                  />
                  <MetricTile
                    icon={TriangleAlert}
                    label="Open critical issues"
                    value={metrics?.openCriticalIssues ?? 0}
                  />
                  <MetricTile
                    icon={Percent}
                    label="Issues resolved"
                    value={
                      metrics?.resolutionRate === undefined
                        ? '—'
                        : `${metrics?.resolutionRate}%`
                    }
                    hint={
                      metrics?.resolutionRate === undefined
                        ? 'No issues yet'
                        : undefined
                    }
                  />
                </div>
              </QueryState>
            </WidgetCard>
          </div>
        </TabsContent>

        {finance ? (
          <TabsContent value="finance" className="space-y-4">
            <FinanceSection />
          </TabsContent>
        ) : null}

        {leave ? (
          <TabsContent value="people" className="space-y-4">
            <LeaveSection />
          </TabsContent>
        ) : null}

        {stores ? (
          <TabsContent value="inventory" className="space-y-4">
            <InventorySection />
          </TabsContent>
        ) : null}
      </Tabs>
    </div>
  );
}
