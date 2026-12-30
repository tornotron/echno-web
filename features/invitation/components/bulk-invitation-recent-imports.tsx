import { useBulkMemberInvitationImports } from '@tornotron/echno-core/member-invitations/hooks';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/shadcn/table';

/** How many past imports the dialog lists. */
export const RECENT_IMPORTS = 5;

function formatWhen(date: Date | undefined) {
  if (!date) return '';
  return date.toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * The organization's latest bulk imports: when, which file, who sent it, and
 * how many rows were sent, failed and skipped. A send refreshes it.
 */
export function BulkInvitationRecentImports({ enabled }: { enabled: boolean }) {
  const { data, isLoading, isError } = useBulkMemberInvitationImports(
    { page: 0, size: RECENT_IMPORTS },
    { enabled }
  );
  const imports = data?.content ?? [];

  return (
    <div className="space-y-2" data-testid="bulk-invitation-recent-imports">
      <p className="text-sm font-semibold">Recent imports</p>
      {isError ? (
        <p className="text-muted-foreground text-sm">
          The import history could not be loaded.
        </p>
      ) : isLoading ? (
        <p className="text-muted-foreground text-sm">Loading</p>
      ) : imports.length === 0 ? (
        <p className="text-muted-foreground text-sm">No imports yet.</p>
      ) : (
        <div className="overflow-auto rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>File</TableHead>
                <TableHead>Uploaded by</TableHead>
                <TableHead className="text-right">Sent</TableHead>
                <TableHead className="text-right">Failed</TableHead>
                <TableHead className="text-right">Skipped</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {imports.map((entry) => (
                <TableRow
                  key={entry.id}
                  data-testid={`bulk-import-${entry.id}`}
                >
                  <TableCell className="text-sm whitespace-nowrap">
                    {formatWhen(entry.uploadedAt)}
                  </TableCell>
                  <TableCell className="max-w-56 truncate text-sm">
                    {entry.fileName ?? 'Unnamed file'}
                  </TableCell>
                  <TableCell className="text-sm">
                    {entry.uploadedByName ?? 'Former user'}
                  </TableCell>
                  <TableCell className="text-right text-sm tabular-nums">
                    {entry.sentCount}
                  </TableCell>
                  <TableCell
                    className={
                      entry.failedCount > 0
                        ? 'text-destructive text-right text-sm tabular-nums'
                        : 'text-right text-sm tabular-nums'
                    }
                  >
                    {entry.failedCount}
                  </TableCell>
                  <TableCell className="text-right text-sm tabular-nums">
                    {entry.skippedCount}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
