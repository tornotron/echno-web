import { AlertCircle, CalendarX } from 'lucide-react';
import { format } from 'date-fns';
import type { Task } from '@tornotron/echno-core/task/types';
import { IssueStatus, type Issue } from '@tornotron/echno-core/issue/types';
import {
  AttentionCard,
  type AttentionItem,
} from '@/components/shared/attention-card';
import { isTaskComplete } from '@/lib/tasks/is-task-complete';
import { routes } from '@/nav';

const DEFAULT_LIMIT = 5;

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
      title: task.title,
      detail: `Task due ${format(task.endDate, 'MMM dd')}`,
      href: detail.tasks.detail(task.id).href,
      icon: CalendarX,
    }));

  const open: AttentionItem[] = issues
    .filter((issue) => issue.status === IssueStatus.open)
    .toSorted(
      (a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    )
    .map((issue) => ({
      key: `issue-${issue.id}`,
      title: issue.title,
      detail: `Issue raised ${format(issue.createdAt, 'MMM dd')}`,
      href: detail.issues.detail(issue.id).href,
      icon: AlertCircle,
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

  return (
    <AttentionCard
      data-testid="project-attention"
      description="Overdue tasks and open issues"
      items={items}
      total={total}
      emptyText="Nothing overdue or open"
    />
  );
}
