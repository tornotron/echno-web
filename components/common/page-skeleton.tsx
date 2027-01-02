import { Card, CardContent, CardHeader } from '@/components/shadcn/card';
import { Skeleton } from '@/components/shadcn/skeleton';
import { cn } from '@/lib/utils/index';

/** The shape of page a {@link PageSkeleton} stands in for. */
export type PageSkeletonVariant = 'list' | 'detail' | 'form' | 'dashboard';

export interface PageSkeletonProps {
  /** Which page shape to draw. Defaults to a list page. */
  variant?: PageSkeletonVariant;
  /** Read out to screen readers while the page loads. */
  label?: string;
  /**
   * Draw the title placeholder. Off where the page's own heading is already
   * on screen and only the body below it is loading.
   */
  withHeader?: boolean;
  className?: string;
}

const ROWS = [0, 1, 2, 3, 4, 5, 6, 7] as const;
const TILES = [0, 1, 2, 3] as const;
const FIELDS = [0, 1, 2, 3, 4, 5] as const;

function HeaderSkeleton() {
  return (
    <div className="page-panel flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="space-y-2">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-4 w-72 max-w-full" />
      </div>
      <Skeleton className="h-9 w-32" />
    </div>
  );
}

function TileRow() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      {TILES.map((i) => (
        <Card key={i}>
          <CardContent className="space-y-2">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-8 w-16" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function ListBody() {
  return (
    <Card>
      <CardHeader>
        <Skeleton className="h-9 w-full max-w-sm" />
      </CardHeader>
      <CardContent className="space-y-3">
        {ROWS.map((i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))}
      </CardContent>
    </Card>
  );
}

function DetailBody() {
  return (
    <>
      <Card>
        <CardContent className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {ROWS.map((i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-5 w-28" />
            </div>
          ))}
        </CardContent>
      </Card>
      <Card>
        <CardContent className="space-y-3">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-24 w-full" />
        </CardContent>
      </Card>
    </>
  );
}

function FormBody() {
  return (
    <Card>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {FIELDS.map((i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-9 w-full" />
            </div>
          ))}
        </div>
        <div className="flex justify-end gap-2">
          <Skeleton className="h-9 w-24" />
          <Skeleton className="h-9 w-28" />
        </div>
      </CardContent>
    </Card>
  );
}

function DashboardBody() {
  return (
    <>
      <TileRow />
      <Skeleton className="h-9 w-80 max-w-full" />
      <div className="grid gap-4 lg:grid-cols-2">
        <Skeleton className="h-64 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    </>
  );
}

/**
 * A placeholder in the shape of the page that is loading.
 *
 * Shown in place of a spinner on an empty screen, so the page keeps its
 * layout from the first frame and nothing jumps when the data arrives. The
 * route-level `loading.tsx` uses it too, so a click answers at once even
 * before the next page's code has loaded.
 */
export function PageSkeleton({
  variant = 'list',
  label = 'Loading',
  withHeader = true,
  className,
}: PageSkeletonProps) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-live="polite"
      className={cn('space-y-4 sm:space-y-6', className)}
    >
      <span className="sr-only">{label}</span>
      {withHeader &&
        (variant === 'dashboard' ? (
          <div className="page-panel space-y-2 p-5">
            <Skeleton className="h-7 w-64" />
            <Skeleton className="h-4 w-56" />
          </div>
        ) : (
          <HeaderSkeleton />
        ))}
      {variant === 'list' && (
        <>
          <TileRow />
          <ListBody />
        </>
      )}
      {variant === 'detail' && <DetailBody />}
      {variant === 'form' && <FormBody />}
      {variant === 'dashboard' && <DashboardBody />}
    </div>
  );
}

/** Rows inside a list's own card, while only the rows are loading. */
export function ListSkeleton({
  rows = 5,
  label = 'Loading',
  className,
}: {
  rows?: number;
  label?: string;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-busy="true"
      className={cn('space-y-3 p-5', className)}
    >
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-10 w-full" />
      ))}
    </div>
  );
}
