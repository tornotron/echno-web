'use client';

import { useRouter } from 'next/navigation';
import { AlertCircle, ArrowLeft } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/shadcn/alert';
import { Button } from '@/components/shadcn/button';
import { PageHeader } from '@/components/common';
import { routes } from '@/nav';
import { useCan } from '@/hooks/use-can';
import { FINANCE_LEDGER_ACCESS } from '@/nav/access/roles';
import { JournalEntriesView } from '@/features/journal-entries';

export default function JournalEntriesPage() {
  const router = useRouter();
  const { allowed, isLoading } = useCan(FINANCE_LEDGER_ACCESS);

  if (isLoading) {
    return null;
  }

  // Listing the entries on JournalEntryControllerWeb asks finance:read, so a
  // caller without it cannot even list them.
  if (!allowed) {
    return (
      <div className="space-y-4">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Access Denied</AlertTitle>
          <AlertDescription>
            You don&apos;t have permission to view the ledger. Journal entries
            are restricted to roles your organization has given this permission.
          </AlertDescription>
        </Alert>
        <Button
          variant="outline"
          onClick={() => router.push(routes.finance.href)}
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Finance
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title="Journal Entries"
        description="Every posting on the general ledger."
        help={
          <p>
            A posted entry cannot be edited. A wrong one is corrected by
            reversing it, which posts a second entry with the debits and credits
            swapped.
          </p>
        }
      />
      <JournalEntriesView />
    </div>
  );
}
