'use client';

/**
 * The GST documents-issued summary: one row per invoice series and number
 * shape, with the first and last number, the count, the cancelled ones and
 * the net issued, and a totals line.
 */
import { FileText } from 'lucide-react';
import type { DocumentsIssuedRow } from '@tornotron/echno-core/finance/types';
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/shadcn/table';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/shadcn/empty';
import { documentsIssuedTotals } from '../lib';

export function DocumentsIssuedTable({
  rows,
}: {
  rows: readonly DocumentsIssuedRow[];
}) {
  if (rows.length === 0) {
    return (
      <Empty variant="default">
        <EmptyMedia variant="icon">
          <FileText className="h-6 w-6" />
        </EmptyMedia>
        <EmptyHeader>
          <EmptyTitle>No invoices dated in this period</EmptyTitle>
          <EmptyDescription>
            No customer invoice or construction sales or service invoice is
            dated between these dates.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  const totals = documentsIssuedTotals(rows);
  const anyDrafts = totals.draftCount > 0;
  const anyLinked = totals.excludedLinkedCount > 0;

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Series</TableHead>
          <TableHead>From number</TableHead>
          <TableHead>To number</TableHead>
          <TableHead className="text-right">Total</TableHead>
          <TableHead className="text-right">Cancelled</TableHead>
          <TableHead className="text-right">Net issued</TableHead>
          {anyDrafts && <TableHead className="text-right">Drafts</TableHead>}
          {anyLinked && (
            <TableHead className="text-right">
              Raised from construction invoices (not counted)
            </TableHead>
          )}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={`${row.series}|${row.numberShape}`}>
            <TableCell>
              <div className="font-medium">{row.seriesLabel}</div>
              <div className="text-muted-foreground font-mono text-xs">
                {row.numberShape}
              </div>
            </TableCell>
            <TableCell className="font-mono">
              {row.firstNumber || '–'}
            </TableCell>
            <TableCell className="font-mono">{row.lastNumber || '–'}</TableCell>
            <TableCell className="text-right tabular-nums">
              {row.totalIssued}
            </TableCell>
            <TableCell className="text-right tabular-nums">
              {row.cancelledCount}
            </TableCell>
            <TableCell className="text-right tabular-nums">
              {row.netIssued}
            </TableCell>
            {anyDrafts && (
              <TableCell className="text-right tabular-nums">
                {row.draftCount}
              </TableCell>
            )}
            {anyLinked && (
              <TableCell className="text-right tabular-nums">
                {row.excludedLinkedCount}
              </TableCell>
            )}
          </TableRow>
        ))}
      </TableBody>
      <TableFooter>
        <TableRow>
          <TableCell colSpan={3} className="font-medium">
            All series
          </TableCell>
          <TableCell className="text-right tabular-nums">
            {totals.totalIssued}
          </TableCell>
          <TableCell className="text-right tabular-nums">
            {totals.cancelledCount}
          </TableCell>
          <TableCell className="text-right tabular-nums">
            {totals.netIssued}
          </TableCell>
          {anyDrafts && (
            <TableCell className="text-right tabular-nums">
              {totals.draftCount}
            </TableCell>
          )}
          {anyLinked && (
            <TableCell className="text-right tabular-nums">
              {totals.excludedLinkedCount}
            </TableCell>
          )}
        </TableRow>
      </TableFooter>
    </Table>
  );
}
