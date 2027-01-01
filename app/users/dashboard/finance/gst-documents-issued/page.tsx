'use client';

import { useState } from 'react';
import { Download } from 'lucide-react';
import { useDocumentsIssued } from '@tornotron/echno-core/finance/hooks';
import { Button } from '@/components/shadcn/button';
import { Card } from '@/components/shadcn/card';
import { DateRangePicker } from '@/components/shadcn/date-picker';
import {
  ErrorState,
  FilterBar,
  FilterField,
  ListSkeleton,
  PageHeader,
} from '@/components/common';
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
        description="The invoice numbers issued in a period, by series, for GSTR-1 Table 13."
        help={
          <>
            <p>
              Each series shows its first and last number, how many were issued,
              how many were cancelled, and the net. The dates are the invoice
              dates.
            </p>
            <p>
              Customer invoices and construction sales and service invoices are
              covered. Purchase and expense bills are other parties&apos;
              invoices and are left out.
            </p>
            <p>
              The customer invoice an approved construction invoice raises is
              only its receivable record, so it is shown as not counted. Those
              records are now numbered on their own (for example
              SCH-AR-0001/2027), and ranges from before that change may show
              gaps in the customer invoice series where they took numbers.
            </p>
          </>
        }
        actions={
          <Button
            variant="outline"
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

      <FilterBar
        label="Period"
        summary={report && !rangeError && `${report.rows.length} series`}
      >
        <FilterField
          label="Invoice dates"
          htmlFor="documents-issued-from"
          className="sm:w-64"
        >
          <DateRangePicker
            fromId="documents-issued-from"
            className="w-full"
            clearable={false}
            from={range.from}
            to={range.to}
            onChange={setRange}
          />
        </FilterField>
      </FilterBar>
      {rangeError && (
        <p role="alert" className="text-destructive text-sm">
          {rangeError}
        </p>
      )}

      <Card className="gap-0 overflow-hidden py-0">
        {rangeError ? null : query.isPending ? (
          <ListSkeleton label="Loading the documents issued" />
        ) : query.isError ? (
          <ErrorState
            title="Could not load the documents issued"
            description={userFacingErrorMessage(
              query.error,
              'Please try again.'
            )}
            onRetry={() => void query.refetch()}
          />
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
