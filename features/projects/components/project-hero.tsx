import type { Project } from '@tornotron/echno-core/project/types';
import { format } from 'date-fns';
import { cn } from '@/lib/utils/index';
import { PROJECT_TYPE_LABELS } from '../constants/project-types';
import { wholePercent } from '../lib/progress-format';
import {
  isIdleProject,
  scheduleNote,
  timeUsedPercent,
} from '../lib/project-schedule';
import { ProjectElevation } from './project-elevation';
import { ProjectProgressBar } from './project-progress-bar';

const day = (date?: Date) => (date ? format(date, 'd MMM yyyy') : 'Not set');

/** The top of a project's page: the same building as its card, and where it stands. */
export function ProjectHero({ project, now }: { project: Project; now: Date }) {
  const progress = wholePercent(project.progress);
  const timeUsed = timeUsedPercent(project, now);
  const note = scheduleNote(project, now);
  const idle = isIdleProject(project.status);
  const gap = timeUsed === null ? null : progress - timeUsed;

  return (
    <section
      aria-label="Project progress"
      className="bg-card text-card-foreground grid overflow-hidden rounded-xl border shadow-sm md:grid-cols-[2fr_3fr]"
    >
      <div className="from-accent/40 to-accent relative flex items-end bg-linear-to-b px-5 pt-10">
        {project.projectType && (
          <span className="text-accent-foreground absolute top-4 left-5 text-xs">
            {PROJECT_TYPE_LABELS[project.projectType]}
          </span>
        )}
        <ProjectElevation
          type={project.projectType}
          progress={progress}
          className={cn(
            '-mb-px h-32 w-full md:h-40',
            idle ? 'text-muted-foreground' : 'text-primary'
          )}
        />
      </div>
      <div className="flex flex-col justify-center p-5 md:p-6">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
          <p className="text-4xl leading-none font-bold tracking-tight tabular-nums">
            {progress}%
            <span className="text-muted-foreground ml-2 text-sm font-normal tracking-normal">
              complete
            </span>
          </p>
          {note && (
            <p
              className={cn(
                'text-base font-semibold',
                note.late && 'text-destructive'
              )}
            >
              {note.text}
            </p>
          )}
        </div>
        <div className="mt-5">
          <ProjectProgressBar
            progress={progress}
            timeUsed={timeUsed}
            idle={idle}
          />
        </div>
        <div className="text-muted-foreground mt-3 flex flex-wrap justify-between gap-x-4 gap-y-1 text-sm tabular-nums">
          <span>
            {day(project.startDate)} – {day(project.endDate)}
          </span>
          {timeUsed !== null && <span>{timeUsed}% of time used</span>}
        </div>
        {gap !== null && !idle && (
          <p className="mt-4 text-sm">
            {gap >= 0
              ? gap === 0
                ? 'Progress matches the time used.'
                : `Progress is ${gap} points ahead of the time used.`
              : `Progress is ${-gap} points behind the time used.`}
          </p>
        )}
      </div>
    </section>
  );
}
