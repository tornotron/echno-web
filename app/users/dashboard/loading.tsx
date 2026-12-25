import { PageSkeleton } from '@/components/common/page-skeleton';

/**
 * Shown the moment a link inside the dashboard is clicked, while the next
 * page loads, so the click visibly lands instead of leaving the old page on
 * screen with no sign of progress.
 */
export default function DashboardLoading() {
  return <PageSkeleton />;
}
