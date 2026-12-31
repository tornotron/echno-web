import Link from 'next/link';
import { AlertCircle, CalendarX, CheckCircle } from 'lucide-react';
import { format } from 'date-fns';
import type { Task } from '@tornotron/echno-core/task/types';
import { IssueStatus, type Issue } from '@tornotron/echno-core/issue/types';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/shadcn/card';
import { isTaskComplete } from '@/lib/tasks/is-task-complete';
import { routes } from '@/nav';

const DEFAULT_LIMIT = 5;

export interface AttentionItem {
  key: string;
  kind: 'overdue-task' | 'open-issue';
  title: string;
  detail: string;
  href: string;
}

/**
 * What on a project wants someone's attention: unfinished tasks past their end
 * date, longest overdue first, then open issues, oldest first. Capped at
 * `limit`; `total` is the full count so the card can say how many more.
 */
export function selectAttentionItems(
  projectId: number,
  tasks: Task[],
  issues: Issue[],
  now: Date,
  limit = DEFAULT_LIMIT
): { items: AttentionItem[]; total: number } {
  const detail = routes.projects.allProjects.detail(projectId);

  const overdue: AttentionItem[] = tasks
    .filter(
      (task): task is Task & { endDate: Date } =>
        !!task.endDate &&
        new Date(task.endDate).getTime() < now.getTime() &&
        !isTaskComplete(task)
    )
    .toSorted(
      (a, b) => new Date(a.endDate).getTime() - new Date(b.endDate).getTime()
    )
    .map((task) => ({
      key: `task-${task.id}`,
      kind: 'overdue-task',
      title: task.title,
      detail: `Task due ${format(task.endDate, 'MMM dd')}`,
      href: detail.tasks.detail(task.id).href,
    }));

  const open: AttentionItem[] = issues
    .filter((issue) => issue.status === IssueStatus.open)
    .toSorted(
      (a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    )
    .map((issue) => ({
      key: `issue-${issue.id}`,
      kind: 'open-issue',
      title: issue.title,
      detail: `Issue raised ${format(issue.createdAt, 'MMM dd')}`,
      href: detail.issues.detail(issue.id).href,
    }));

  const all = [...overdue, ...open];
  return { items: all.slice(0, limit), total: all.length };
}

interface ProjectAttentionCardProps {
  projectId: number;
  tasks: Task[];
  issues: Issue[];
  now?: Date;
}

/** The project dashboard's right-hand summary of overdue tasks and open issues. */
export function ProjectAttentionCard({
  projectId,
  tasks,
  issues,
  now = new Date(),
}: ProjectAttentionCardProps) {
  const { items, total } = selectAttentionItems(projectId, tasks, issues, now);
  const more = total - items.length;

  return (
    <Card data-testid="project-attention">
      <CardHeader>
        <CardTitle className="text-sm font-semibold">Needs Attention</CardTitle>
        <CardDescription className="text-muted-foreground text-xs">
          Overdue tasks and open issues
        </CardDescription>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <div className="flex items-center gap-2 text-sm text-zinc-500 dark:text-zinc-400">
            <CheckCircle className="h-4 w-4 text-green-600" />
            Nothing overdue or open
          </div>
        ) : (
          <ul className="space-y-1">
            {items.map((item) => {
              const Icon =
                item.kind === 'overdue-task' ? CalendarX : AlertCircle;
              return (
                <li key={item.key}>
                  <Link
                    href={item.href}
                    className="hover:bg-muted/60 flex items-start gap-2.5 rounded-md px-2 py-2 transition-colors"
                  >
                    <Icon className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                    <span className="min-w-0">
                      <span className="block truncate text-sm text-zinc-800 dark:text-zinc-200">
                        {item.title}
                      </span>
                      <span className="block text-xs text-zinc-500 dark:text-zinc-400">
                        {item.detail}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
        {more > 0 && (
          <p className="mt-2 px-2 text-xs text-zinc-500 dark:text-zinc-400">
            and {more} more
          </p>
        )}
      </CardContent>
    </Card>
  );
}
