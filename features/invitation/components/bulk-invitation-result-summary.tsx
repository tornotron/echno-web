import type {
  BulkMemberInvitationOutcome,
  BulkMemberInvitationResult,
} from '@tornotron/echno-core/member-invitations/types';
import { Badge } from '@/components/shadcn/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/shadcn/table';

const OUTCOME_LABELS: Record<BulkMemberInvitationOutcome, string> = {
  SENT: 'Sent',
  ALREADY_MEMBER: 'Already an employee',
  ALREADY_INVITED: 'Already invited',
  FAILED: 'Failed',
  UNKNOWN: 'Unknown',
};

/** What sending a list did, with every row's outcome. */
export function BulkInvitationResultSummary({
  result,
}: {
  result: BulkMemberInvitationResult;
}) {
  return (
    <div className="space-y-3" data-testid="bulk-invitation-result">
      <p className="text-sm" data-testid="bulk-invitation-result-summary">
        {result.sentCount} sent
        {result.skippedCount > 0 && `, ${result.skippedCount} skipped`}
        {result.failedCount > 0 && (
          <span className="text-destructive">
            , {result.failedCount} failed
          </span>
        )}
        . Each person who was sent an invitation joins when they accept the
        link; follow them on the Invitations page.
      </p>
      <div className="max-h-[50vh] overflow-auto rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Row</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Outcome</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {result.rows.map((row) => (
              <TableRow
                key={row.rowNumber}
                data-testid={`bulk-result-${row.rowNumber}`}
              >
                <TableCell className="text-muted-foreground text-xs">
                  {row.rowNumber}
                </TableCell>
                <TableCell className="text-sm">{row.email ?? ''}</TableCell>
                <TableCell className="text-sm">
                  <Badge
                    variant={
                      row.outcome === 'FAILED' ? 'destructive' : 'outline'
                    }
                  >
                    {OUTCOME_LABELS[row.outcome]}
                  </Badge>
                  {row.errors.map((e) => (
                    <p key={e} className="text-muted-foreground mt-1 text-xs">
                      {e}
                    </p>
                  ))}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
