import { cn } from '@/lib/utils/index';

/** Progress as a bar, with a mark at how much of the planned time has gone. */
export function ProjectProgressBar({
  progress,
  timeUsed,
  idle = false,
}: {
  progress: number;
  timeUsed: number | null;
  /** No work is going on: the bar loses its colour. */
  idle?: boolean;
}) {
  return (
    <div aria-hidden="true" className="relative">
      <div className="bg-muted shadow-well h-2 overflow-hidden rounded-full">
        <div
          className={cn(
            'h-full rounded-full',
            idle ? 'bg-muted-foreground' : 'bg-primary'
          )}
          style={{ width: `${progress}%` }}
        />
      </div>
      {timeUsed !== null && (
        <span
          className="bg-foreground ring-card absolute -top-1 h-4 w-0.5 -translate-x-1/2 rounded-full ring-2"
          style={{ left: `${timeUsed}%` }}
        />
      )}
    </div>
  );
}
