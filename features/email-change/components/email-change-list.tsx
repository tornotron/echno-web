'use client';

import { useState } from 'react';
import {
  EmptyState,
  FilterBar,
  ListSkeleton,
  LoadErrorNotice,
  PageHeader,
} from '@/components/common';
import { Button } from '@/components/shadcn/button';
import { Card } from '@/components/shadcn/card';
import { useEmailChangeRequests } from '@tornotron/echno-core/email-change-requests/hooks';
import { useCan } from '@/hooks/use-can';
import { EMAIL_CHANGE_ACCESS } from '@/nav/access/roles';
import { EmailChangeTable } from './email-change-table';
import { MailCheck } from 'lucide-react';

/** The largest page the backend serves. */
const PAGE = { pageNo: 0, pageSize: 500 } as const;

/**
 * The organization's sign-in email change requests: the waiting ones by
 * default, or all of them, newest first, with the decision controls.
 */
export function EmailChangeList() {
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
      />
      <FilterBar
        label="Which requests to show"
        summary={
          data && data.length > 0
            ? `${data.length} ${data.length === 1 ? 'request' : 'requests'}`
            : undefined
        }
      >
        <div className="flex gap-2">
          <Button
            size="sm"
            variant={waitingOnly ? 'default' : 'outline'}
            aria-pressed={waitingOnly}
            onClick={() => setWaitingOnly(true)}
          >
            Waiting
          </Button>
          <Button
            size="sm"
            variant={waitingOnly ? 'outline' : 'default'}
            aria-pressed={!waitingOnly}
            onClick={() => setWaitingOnly(false)}
          >
            All
          </Button>
        </div>
      </FilterBar>
      {error ? (
        <LoadErrorNotice error={error} />
      ) : isLoading ? (
        <Card className="py-0">
          <ListSkeleton label="Loading requests" />
        </Card>
      ) : data?.length ? (
        <EmailChangeTable requests={data} />
      ) : (
        <Card className="py-0">
          <EmptyState
            icon={MailCheck}
            title={waitingOnly ? 'No requests are waiting' : 'No requests yet'}
            description="When someone asks to sign in with a different email address, their request appears here for a decision."
            action={
              waitingOnly ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setWaitingOnly(false)}
                >
                  See all requests
                </Button>
              ) : undefined
            }
          />
        </Card>
      )}
    </div>
  );
}
