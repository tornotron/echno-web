'use client';

import { useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import { useDocumentsIssued } from '@tornotron/echno-core/finance/hooks';
import { Button } from '@/components/shadcn/button';
import { Card } from '@/components/shadcn/card';
import { Input } from '@/components/shadcn/input';
import { Label } from '@/components/shadcn/label';
import { PageHeader } from '@/components/common';
import { AccessGate } from '@/components/common/access-gate';
import { routes } from '@/nav';
import { FINANCE_REPORTS_ACCESS } from '@/nav/access/roles';
import { downloadCsv } from '@/lib/utils/csv-utils';
import { userFacingErrorMessage } from '@/lib/utils/api-utils';
import {
  DocumentsIssuedTable,
  documentsIssuedCsvRows,
  documentsIssuedFilename,
  documentsIssuedRangeError,
  previousMonthRange,
} from '@/features/gst-documents-issued';

function GstDocumentsIssuedContent() {
  const [range, setRange] = useState(() => previousMonthRange(new Date()));
  const rangeError = documentsIssuedRangeError(range.from, range.to);
  const query = useDocumentsIssued(
    rangeError ? '' : range.from,
    rangeError ? '' : range.to
  );
  const report = query.data;

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title="GST Documents Issued"
        description="The invoice numbers issued in a period, for GSTR-1 Table 13: each series with its first and last number, how many were issued, how many were cancelled, and the net. Customer invoices and construction sales and service invoices are covered; purchase and expense bills are other parties' invoices and are left out. The customer invoice an approved construction invoice raises is only its receivable record, so it is shown as not counted: those records are now numbered on their own (for example SCH-AR-0001/2027), and ranges from before that change may show gaps in the customer invoice series where they took numbers. The dates are the invoice dates."
        actions={
          <Button
            variant="outline"
            size="sm"
            disabled={!report || report.rows.length === 0 || !!rangeError}
            onClick={() =>
              report &&
              downloadCsv(
                documentsIssuedFilename(range.from, range.to),
                documentsIssuedCsvRows(report)
              )
            }
          >
            <Download className="mr-2 h-4 w-4" />
            Download CSV
          </Button>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="space-y-1">
          <Label htmlFor="documents-issued-from">From</Label>
          <Input
            id="documents-issued-from"
            type="date"
            className="w-full sm:w-44"
            value={range.from}
            onChange={(event) =>
              setRange((current) => ({ ...current, from: event.target.value }))
            }
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="documents-issued-to">To</Label>
          <Input
            id="documents-issued-to"
            type="date"
            className="w-full sm:w-44"
            value={range.to}
            onChange={(event) =>
              setRange((current) => ({ ...current, to: event.target.value }))
            }
          />
        </div>
      </div>
      {rangeError && (
        <p role="alert" className="text-destructive text-sm">
          {rangeError}
        </p>
      )}

      <Card className="p-0">
        {rangeError ? null : query.isPending ? (
          <div className="flex items-center justify-center p-12">
            <Loader2 className="text-muted-foreground h-6 w-6 animate-spin" />
          </div>
        ) : query.isError ? (
          <p role="alert" className="text-destructive p-6 text-sm">
            {userFacingErrorMessage(
              query.error,
              'Could not load the documents issued. Please try again.'
            )}
          </p>
        ) : (
          <DocumentsIssuedTable rows={report?.rows ?? []} />
        )}
      </Card>

      {report && report.rows.some((row) => row.draftCount > 0) && (
        <p className="text-muted-foreground text-sm">
          Drafts already hold their number in the series, so they are counted in
          the total. Issue or cancel them before filing.
        </p>
      )}
    </div>
  );
}

export default function GstDocumentsIssuedPage() {
  return (
    <AccessGate
      config={FINANCE_REPORTS_ACCESS}
      subject="view the GST documents issued"
      allowed="roles your organization has given finance read access"
      backHref={routes.finance.href}
      backLabel="Back to Finance"
    >
      <GstDocumentsIssuedContent />
    </AccessGate>
  );
}
