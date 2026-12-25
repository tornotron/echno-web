import { AlertCircle } from 'lucide-react';
import { LoadErrorNotice } from './load-error';
import { PageSkeleton, type PageSkeletonVariant } from './page-skeleton';

interface OrgGuardProps {
  isLoading: boolean;
  error: unknown;
  organizationId?: number;
  children: React.ReactNode;
  /** Shape of the placeholder shown while loading. Defaults to a list page. */
  skeleton?: PageSkeletonVariant;
}

export function OrgGuard({
  isLoading,
  error,
  organizationId,
  children,
  skeleton = 'list',
}: OrgGuardProps) {
  if (isLoading) {
    return <PageSkeleton variant={skeleton} />;
  }

  if (error) {
    return <LoadErrorNotice error={error} />;
  }

  if (!organizationId) {
    return (
      <div className="flex min-h-[400px] flex-col items-center justify-center">
        <AlertCircle className="mb-4 h-12 w-12 text-yellow-500" />
        <h2 className="mb-2 text-xl font-semibold">No Organization Selected</h2>
        <p className="text-zinc-500">
          Please select an organization to view this page.
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
