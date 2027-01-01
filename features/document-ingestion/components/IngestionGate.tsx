'use client';

import { getErrorMessage } from '@tornotron/echno-core';
import { useDocumentIngestionStatus } from '@tornotron/echno-core/document-ingestion/hooks';
import { isModuleDisabled } from '@tornotron/echno-core/document-ingestion/services';
import { ErrorState, ListSkeleton } from '@/components/common';
import { Card } from '@/components/shadcn/card';

/**
 * Renders its children only once the backend says the module is open to the
 * organization. A 403 `MODULE_DISABLED` is an answer, so nothing renders at
 * all; any other failure says what went wrong. The route's `ModuleGuard`
 * already sends an organization without the module away, and this keeps the
 * screens dark in the window before that answer arrives, and when the
 * operator switch is off while the nav still lists the module.
 */
export function IngestionGate({ children }: { children: React.ReactNode }) {
  const { isLoading, isError, error, refetch } = useDocumentIngestionStatus();

  if (isLoading) {
    return (
      <Card className="py-0">
        <ListSkeleton />
      </Card>
    );
  }
  if (isError) {
    if (isModuleDisabled(error)) return null;
    return (
      <Card className="py-0">
        <ErrorState
          title="Document import could not be opened"
          description={getErrorMessage(error)}
          onRetry={() => void refetch()}
        />
      </Card>
    );
  }
  return <>{children}</>;
}
