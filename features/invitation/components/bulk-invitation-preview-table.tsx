import type {
  BulkMemberInvitationPreview,
  BulkMemberInvitationRowStatus,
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

const STATUS_LABELS: Record<BulkMemberInvitationRowStatus, string> = {
  READY: 'Ready',
  INVALID: 'Fix in the sheet',
  ALREADY_MEMBER: 'Already an employee',
  ALREADY_INVITED: 'Already invited',
  UNKNOWN: 'Will not be sent',
};

/**
 * The people read from an uploaded sheet, row by row, with what is wrong with
 * each row or why it is skipped. Only the ready rows are sent.
 */
export function BulkInvitationPreviewTable({
  preview,
}: {
  preview: BulkMemberInvitationPreview;
}) {
  return (
    <div className="space-y-3" data-testid="bulk-invitation-preview">
      <p className="text-sm" data-testid="bulk-invitation-preview-summary">
        {preview.sheetName ? `Sheet "${preview.sheetName}": ` : ''}
        {preview.readyCount} ready
        {preview.invalidCount > 0 && (
          <span className="text-destructive">
            , {preview.invalidCount} with problems
          </span>
        )}
        {preview.skippedCount > 0 && `, ${preview.skippedCount} skipped`}.
        {preview.invalidCount > 0 &&
          ' Rows with problems are not sent; fix them in the sheet and upload it again, or send the ready ones now.'}
      </p>
      {preview.fileErrors.length > 0 && (
        <ul
          className="text-destructive list-disc pl-5 text-sm"
          data-testid="bulk-invitation-file-errors"
        >
          {preview.fileErrors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}
      {preview.rows.length > 0 && (
        <div className="max-h-[45vh] overflow-auto rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Row</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Designation</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Result</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {preview.rows.map((row) => (
                <TableRow
                  key={row.rowNumber}
                  data-testid={`bulk-row-${row.rowNumber}`}
                  className={
                    row.status === 'INVALID' ? 'bg-destructive/5' : undefined
                  }
                >
                  <TableCell className="text-muted-foreground text-xs">
                    {row.rowNumber}
                  </TableCell>
                  <TableCell className="text-sm">{row.name ?? ''}</TableCell>
                  <TableCell className="text-sm">{row.email ?? ''}</TableCell>
                  <TableCell className="text-sm">
                    {row.designation ?? ''}
                  </TableCell>
                  <TableCell className="text-sm whitespace-nowrap">
                    {row.phone ?? ''}
                  </TableCell>
                  <TableCell className="text-sm">
                    <Badge
                      variant={row.status === 'READY' ? 'outline' : 'secondary'}
                    >
                      {STATUS_LABELS[row.status]}
                    </Badge>
                    {row.errors.length > 0 && (
                      <ul
                        className={
                          row.status === 'INVALID'
                            ? 'text-destructive mt-1 space-y-0.5'
                            : 'text-muted-foreground mt-1 space-y-0.5'
                        }
                      >
                        {row.errors.map((e) => (
                          <li key={e}>{e}</li>
                        ))}
                      </ul>
                    )}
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
