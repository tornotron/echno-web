import {
  StatTile,
  StatTileGrid,
  shareOf,
} from '@/components/shared/stat-tiles';
import { AlertCircle, Clock, CheckCircle, FileText } from 'lucide-react';

interface IssueStatsCardProps {
  totalIssues: number;
  openIssues: number;
  inProgressIssues: number;
  resolvedIssues: number;
  totalDescription?: string;
}

export function IssueStatsCard({
  totalIssues,
  openIssues,
  inProgressIssues,
  resolvedIssues,
  totalDescription = 'across all projects',
}: IssueStatsCardProps) {
  const stats = [
    {
      label: 'Total Issues',
      count: totalIssues,
      icon: FileText,
      description: totalDescription,
      tone: 'blue',
      share: undefined,
    },
    {
      label: 'Open',
      count: openIssues,
      icon: AlertCircle,
      description: 'need attention',
      tone: 'red',
      share: shareOf(openIssues, totalIssues),
    },
    {
      label: 'In Progress',
      count: inProgressIssues,
      icon: Clock,
      description: 'being worked on',
      tone: 'blue',
      share: shareOf(inProgressIssues, totalIssues),
    },
    {
      label: 'Resolved',
      count: resolvedIssues,
      icon: CheckCircle,
      description: 'successfully closed',
      tone: 'green',
      share: shareOf(resolvedIssues, totalIssues),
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
