import {
  StatTile,
  StatTileGrid,
  shareOf,
} from '@/components/shared/stat-tiles';
import { ListTodo, Clock, Activity, CheckCircle } from 'lucide-react';

interface TaskStatsCardProps {
  totalTasks: number;
  upcomingTasks: number;
  onGoingTasks: number;
  completedTasks: number;
  totalDescription?: string;
}

export function TaskStatsCard({
  totalTasks,
  upcomingTasks,
  onGoingTasks,
  completedTasks,
  totalDescription = 'across this project',
}: TaskStatsCardProps) {
  const stats = [
    {
      label: 'Total Tasks',
      count: totalTasks,
      icon: ListTodo,
      description: totalDescription,
      tone: 'blue',
      share: undefined,
    },
    {
      label: 'Upcoming',
      count: upcomingTasks,
      icon: Clock,
      description: 'not yet started',
      tone: 'neutral',
      share: shareOf(upcomingTasks, totalTasks),
    },
    {
      label: 'On Going',
      count: onGoingTasks,
      icon: Activity,
      description: 'currently in progress',
      tone: 'blue',
      share: shareOf(onGoingTasks, totalTasks),
    },
    {
      label: 'Completed',
      count: completedTasks,
      icon: CheckCircle,
      description: 'successfully done',
      tone: 'green',
      share: shareOf(completedTasks, totalTasks),
    },
  ] as const;

  return (
    <StatTileGrid>
      {stats.map(({ label, count, icon, description, tone, share }) => (
        <StatTile
          key={label}
          label={label}
          value={count}
          icon={icon}
          hint={description}
          tone={tone}
          share={share}
        />
      ))}
    </StatTileGrid>
  );
}
