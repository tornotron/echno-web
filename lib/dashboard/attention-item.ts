import type { LucideIcon } from 'lucide-react';

/** One row on a dashboard's Needs Attention card. */
export interface AttentionItem {
  key: string;
  title: string;
  detail: string;
  href: string;
  icon: LucideIcon;
  /** Red for what is late or blocking, amber for what is waiting on someone. */
  tone?: 'red' | 'amber';
}
