'use client';

import { useState } from 'react';
import Link from 'next/link';
import { format } from 'date-fns';
import { useProjectClientRemarks } from '@tornotron/echno-core/client-remarks/hooks';
import {
  ClientRemarkItemType,
  ClientRemarkStatus,
  clientRemarkItemTypeLabels,
  clientRemarkStatusLabels,
  type ClientRemark,
} from '@tornotron/echno-core/client-remarks/types';
import { Badge } from '@/components/shadcn/badge';
import { Button } from '@/components/shadcn/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/shadcn/card';
import { Skeleton } from '@/components/shadcn/skeleton';
import { Switch } from '@/components/shadcn/switch';
import { useCan } from '@/hooks/use-can';
import { CLIENT_REMARK_READ_ACCESS } from '@/nav/access/roles';
import { routes } from '@/nav';
import { getErrorMessage } from '@tornotron/echno-core';
import { ResolveClientRemarkDialog } from './resolve-client-remark-dialog';

/** The page an item's remark links to. */
export function itemHref(remark: ClientRemark): string | null {
  switch (remark.itemType) {
    case ClientRemarkItemType.task: {
      return remark.projectId
        ? routes.projects.allProjects
            .detail(remark.projectId)
            .tasks.detail(remark.itemId).href
        : null;
    }
    case ClientRemarkItemType.inspection: {
      return routes.inspections.detail(remark.itemId).href;
    }
    case ClientRemarkItemType.bill: {
      return routes.inspections.billing.bills.detail(remark.itemId).href;
    }
    default: {
      return null;
    }
  }
}

/**
 * The project's client remarks, newest first. Opens on the open remarks sent
 * to the caller, and can widen to every remark the caller may read.
 */
export function ClientRemarksPanel({ projectId }: { projectId: number }) {
  const { allowed: canRead } = useCan(CLIENT_REMARK_READ_ACCESS);
  const [mineOnly, setMineOnly] = useState(true);
  const [openOnly, setOpenOnly] = useState(true);
  const [pageNo, setPageNo] = useState(0);
  const [resolving, setResolving] = useState<ClientRemark | null>(null);
  const query = useProjectClientRemarks(
    projectId,
    {
      pageNo,
      routedToMe: mineOnly,
      status: openOnly ? ClientRemarkStatus.open : undefined,
    },
    { enabled: canRead }
  );
  const rows = query.data?.content ?? [];

  return (
    <Card data-testid="client-remarks-panel">
      <CardHeader>
        <CardTitle>Client remarks</CardTitle>
        <CardDescription>
          Remarks the client or owner left on this project&apos;s tasks,
          inspections and bills. An open remark holds changes to its item until
          it is resolved with a note.
        </CardDescription>
        <div className="flex flex-wrap gap-4 pt-2 text-sm">
          <label className="flex items-center gap-2">
            <Switch
              aria-label="Only remarks sent to me"
              checked={mineOnly}
              onCheckedChange={(next) => {
                setMineOnly(next);
                setPageNo(0);
              }}
            />
            Sent to me
          </label>
          <label className="flex items-center gap-2">
            <Switch
              aria-label="Only open remarks"
              checked={openOnly}
              onCheckedChange={(next) => {
                setOpenOnly(next);
                setPageNo(0);
              }}
            />
            Open only
          </label>
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        {canRead ? null : (
          <p className="text-muted-foreground text-sm">
            You do not have access to client remarks on this project.
          </p>
        )}
        {canRead &&
          (query.isPending ? (
            <Skeleton className="h-24 w-full" />
          ) : query.isError ? (
            <p className="text-destructive text-sm">
              {getErrorMessage(query.error)}
            </p>
          ) : rows.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              {mineOnly
                ? 'No client remarks sent to you.'
                : 'No client remarks.'}
            </p>
          ) : (
            <ul className="divide-y rounded-md border">
              {rows.map((remark) => {
                const href = itemHref(remark);
                return (
                  <li
                    key={remark.id}
                    className="flex flex-wrap items-start justify-between gap-3 p-3"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-sm">
                        <Badge variant="outline">
                          {clientRemarkItemTypeLabels[remark.itemType]}
                        </Badge>
                        {href ? (
                          <Link
                            href={href}
                            className="font-medium hover:underline"
                          >
                            {remark.itemLabel || remark.itemId}
                          </Link>
                        ) : (
                          <span className="font-medium">
                            {remark.itemLabel || remark.itemId}
                          </span>
                        )}
                        <Badge
                          variant={
                            remark.status === ClientRemarkStatus.open
                              ? 'default'
                              : 'secondary'
                          }
                        >
                          {clientRemarkStatusLabels[remark.status]}
                        </Badge>
                      </div>
                      <p className="text-sm whitespace-pre-wrap">
                        {remark.body}
                      </p>
                      <p className="text-muted-foreground text-xs">
                        {remark.authorName ?? 'Client'}
                        {remark.createdAt
                          ? `, ${format(new Date(remark.createdAt), 'PPp')}`
                          : ''}
                        {remark.routedToName
                          ? `. Sent to ${remark.routedToMe ? 'you' : remark.routedToName}.`
                          : ''}
                      </p>
                      {remark.resolutionNote && (
                        <p className="text-xs text-zinc-700 dark:text-zinc-300">
                          Resolved by {remark.resolvedByName ?? 'staff'}:{' '}
                          {remark.resolutionNote}
                        </p>
                      )}
                    </div>
                    {remark.status === ClientRemarkStatus.open &&
                      remark.routedToMe && (
                        <Button size="sm" onClick={() => setResolving(remark)}>
                          Resolve
                        </Button>
                      )}
                  </li>
                );
              })}
            </ul>
          ))}
        {query.data && query.data.totalPages > 1 && (
          <div className="flex items-center justify-end gap-2 pt-2">
            <Button
              size="sm"
              variant="outline"
              disabled={pageNo === 0}
              onClick={() => setPageNo((page) => Math.max(0, page - 1))}
            >
              Previous
            </Button>
            <span className="text-muted-foreground text-xs">
              Page {pageNo + 1} of {query.data.totalPages}
            </span>
            <Button
              size="sm"
              variant="outline"
              disabled={pageNo + 1 >= query.data.totalPages}
              onClick={() => setPageNo((page) => page + 1)}
            >
              Next
            </Button>
          </div>
        )}
      </CardContent>
      {resolving && (
        <ResolveClientRemarkDialog
          remark={resolving}
          open={!!resolving}
          onOpenChange={(next) => {
            if (!next) setResolving(null);
          }}
        />
      )}
    </Card>
  );
}
