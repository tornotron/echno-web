'use client';

import { useState } from 'react';
import { AccessGate, LoadErrorNotice, PageHeader } from '@/components/common';
import { Button } from '@/components/shadcn/button';
import { Card, CardContent } from '@/components/shadcn/card';
import { useEmailChangeRequests } from '@tornotron/echno-core/email-change-requests/hooks';
import { EMAIL_CHANGE_ACCESS, EmailChangeTable } from '@/features/email-change';
import { routes } from '@/nav';
import { useCan } from '@/hooks/use-can';

/** The largest page the backend serves. */
const PAGE = { pageNo: 0, pageSize: 500 } as const;

function EmailChangeList() {
  const [waitingOnly, setWaitingOnly] = useState(true);
  const { allowed } = useCan(EMAIL_CHANGE_ACCESS);
  const { data, isLoading, error } = useEmailChangeRequests(
    waitingOnly ? { ...PAGE, status: 'PENDING' } : PAGE,
    { enabled: allowed }
  );

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title="Email Change Requests"
        description="People who asked to sign in with a different email address. Approving changes it in Echno and at sign-in."
        actions={
          <div className="flex gap-2">
            <Button
              variant={waitingOnly ? 'default' : 'outline'}
              onClick={() => setWaitingOnly(true)}
            >
              Waiting
            </Button>
            <Button
              variant={waitingOnly ? 'outline' : 'default'}
              onClick={() => setWaitingOnly(false)}
            >
              All
            </Button>
          </div>
        }
      />
      {error ? (
        <LoadErrorNotice error={error} />
      ) : isLoading ? null : data?.length ? (
        <EmailChangeTable requests={data} />
      ) : (
        <Card>
          <CardContent className="text-muted-foreground py-8 text-center text-sm">
            {waitingOnly ? 'No requests are waiting.' : 'No requests yet.'}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default function EmailChangesPage() {
  return (
    <AccessGate
      config={EMAIL_CHANGE_ACCESS}
      subject="review email change requests"
      allowed="System Admins"
      backHref={routes.workforce.employees.href}
      backLabel="Back to Employees"
    >
      <EmailChangeList />
    </AccessGate>
  );
}
