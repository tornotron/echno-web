import Link from 'next/link';
import { format } from 'date-fns';
import {
  ArrowRight,
  CheckCircle2,
  CircleDot,
  Clock,
  ListTodo,
  MapPin,
  Pause,
  ThumbsUp,
  Users,
  XCircle,
  type LucideIcon,
} from 'lucide-react';
import {
  ProjectStatus,
  getProjectStatusLabel,
} from '@tornotron/echno-core/project/types';
import type { ProjectSummary } from '@tornotron/echno-core/project/types';
import { cn } from '@/lib/utils/index';
import { routes } from '@/nav';
import { PROJECT_TYPE_LABELS } from '../constants/project-types';
import { wholePercent } from '../lib/progress-format';
import {
  isIdleProject,
  scheduleNote,
  timeUsedPercent,
} from '../lib/project-schedule';
import { ProjectProgressBar } from './project-progress-bar';
import { ProjectElevation } from './project-elevation';

const STATUS: Record<
  ProjectStatus,
  { icon: LucideIcon; pill: string; dot: string }
> = {
  [ProjectStatus.open]: {
    icon: CircleDot,
    pill: 'bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300',
    dot: 'bg-green-600 dark:bg-green-400',
  },
  [ProjectStatus.upcoming]: {
    icon: Clock,
    pill: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300',
    dot: 'bg-blue-600 dark:bg-blue-400',
  },
  [ProjectStatus.approved]: {
    icon: ThumbsUp,
    pill: 'bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300',
    dot: 'bg-teal-600 dark:bg-teal-400',
  },
  [ProjectStatus.completed]: {
    icon: CheckCircle2,
    pill: 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300',
    dot: 'bg-purple-600 dark:bg-purple-400',
  },
  [ProjectStatus.closed]: {
    icon: CheckCircle2,
    pill: 'bg-background text-muted-foreground',
    dot: 'bg-muted-foreground',
  },
  [ProjectStatus.onHold]: {
    icon: Pause,
    pill: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
    dot: 'bg-amber-600 dark:bg-amber-400',
  },
  [ProjectStatus.cancelled]: {
    icon: XCircle,
    pill: 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300',
    dot: 'bg-red-600 dark:bg-red-400',
  },
  [ProjectStatus.dropped]: {
    icon: XCircle,
    pill: 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300',
    dot: 'bg-red-600 dark:bg-red-400',
  },
};

/** The colour a status is marked with in the filter bar. */
export const projectStatusDot = (status: ProjectStatus) => STATUS[status].dot;

const day = (date?: Date) => (date ? format(date, 'd MMM yyyy') : 'Not set');
const count = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`;

/** One project in the grid: its building, how far along it is, and by when. */
export function ProjectCard({
  project,
  now,
  onIntent,
}: {
  project: ProjectSummary;
  now: Date;
  /** The reader is about to open it: a chance to fetch ahead. */
  onIntent?: () => void;
}) {
  const progress = wholePercent(project.progress);
  const timeUsed = timeUsedPercent(project, now);
  const note = scheduleNote(project, now);
  const { icon: StatusIcon, pill } = STATUS[project.status];
  const idle = isIdleProject(project.status);
  const place =
    [project.projectCity, project.projectState].filter(Boolean).join(', ') ||
    project.projectAddress;

  return (
    <Link
      href={routes.projects.allProjects.detail(project.id).href}
      onMouseEnter={onIntent}
      onFocus={onIntent}
      className="group bg-card text-card-foreground hover:border-primary/50 focus-visible:ring-ring flex h-full flex-col overflow-hidden rounded-xl border shadow-sm transition-[box-shadow,border-color] duration-200 hover:shadow-md focus-visible:ring-2 focus-visible:outline-none"
    >
      <div className="from-accent/40 to-accent relative bg-linear-to-b px-5 pt-11">
        <span
          className={cn(
            'absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium',
            pill
          )}
        >
          <StatusIcon aria-hidden="true" className="size-3.5" />
          {getProjectStatusLabel(project.status)}
        </span>
        {project.projectType && (
          <span className="text-accent-foreground absolute top-4 right-5 text-xs">
            {PROJECT_TYPE_LABELS[project.projectType]}
          </span>
        )}
        <ProjectElevation
          type={project.projectType}
          progress={progress}
          className={cn(
            'mx-auto -mb-px h-28 w-full',
            idle ? 'text-muted-foreground' : 'text-primary'
          )}
        />
      </div>

      <div className="flex flex-1 flex-col gap-4 p-5">
        <div className="min-w-0">
          <h2 className="line-clamp-2 text-base leading-snug font-semibold">
            {project.projectName}
          </h2>
          <p
            className="text-muted-foreground mt-1 flex items-center gap-1.5 text-sm"
            title={project.projectAddress}
          >
            <MapPin aria-hidden="true" className="size-3.5 shrink-0" />
            <span className="truncate">{place}</span>
          </p>
        </div>

        <div className="mt-auto">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-2xl leading-none font-bold tracking-tight tabular-nums">
              {progress}%
              <span className="text-muted-foreground ml-1.5 text-xs font-normal tracking-normal">
                complete
              </span>
            </p>
            {note && (
              <p
                className={cn(
                  'text-sm font-medium',
                  note.late && 'text-destructive'
                )}
              >
                {note.text}
              </p>
            )}
          </div>

          <div className="mt-3">
            <ProjectProgressBar
              progress={progress}
              timeUsed={timeUsed}
              idle={idle}
            />
          </div>

          <div className="text-muted-foreground mt-2.5 flex flex-wrap justify-between gap-x-3 gap-y-1 text-xs tabular-nums">
            <span>
              {day(project.startDate)} – {day(project.endDate)}
            </span>
            {timeUsed !== null && <span>{timeUsed}% of time used</span>}
          </div>
        </div>

        <div className="text-muted-foreground flex items-center gap-4 border-t pt-4 text-sm">
          <span className="flex items-center gap-1.5">
            <Users aria-hidden="true" className="size-3.5" />
            {count(project.memberCount, 'member')}
          </span>
          <span className="flex items-center gap-1.5">
            <ListTodo aria-hidden="true" className="size-3.5" />
            {count(project.taskCount, 'task')}
          </span>
          <ArrowRight
            aria-hidden="true"
            className="group-hover:text-primary ml-auto size-4 transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transform-none"
          />
        </div>
      </div>
    </Link>
  );
}
