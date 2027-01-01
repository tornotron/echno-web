'use client';

import { StatTile, StatTileGrid } from '@/components/shared/stat-tiles';
import { useCallback } from 'react';
import { useInvoices } from '@/hooks/invoices';
import { useProjects } from '@tornotron/echno-core/project/hooks';
import { useVendors } from '@tornotron/echno-core/vendor/hooks';
import { PageHeader, ActiveFilterChip, AccessGate } from '@/components/common';
import { useEmployeeFilterFromParams } from '@/hooks/use-employee-filter';
import { Button } from '@/components/shadcn/button';
import { FileText, DollarSign, CheckCircle, Clock } from 'lucide-react';
import Link from 'next/link';
import { routes } from '@/nav';
import { ConstructionInvoiceStatus } from '@/types/finance/invoice';
import { InvoicesFeature } from '@/features/invoices';
import { resolveStampName } from '@/lib/utils/user-reference';
import {
  CONSTRUCTION_INVOICES_ACCESS,
  FINANCE_CREATE_ACCESS,
} from '@/nav/access/roles';
import { Can } from '@/components/common/can';
import { formatRupeesShort } from '@/lib/utils/currency';

function InvoicesPageContent() {
  const { data: invoices = [], isLoading, isError } = useInvoices();
  const { data: projects = [] } = useProjects();
  const { data: vendors = [] } = useVendors();

  // A `?userId=` link carries only the id, and there is no client-side user
  // directory. The invoices already loaded carry the name the backend resolved
  // for each stamp, so the chip is worded from those rather than left as
  // `User #<id>`.
  const resolveUserName = useCallback(
    (userId: number) =>
      resolveStampName(
        invoices.flatMap((i) => [
          { id: i.submittedBy, name: i.submittedByName },
          { id: i.approvedBy, name: i.approvedByName },
          { id: i.paymentRecordedBy, name: i.paymentRecordedByName },
        ]),
        userId
      ),
    [invoices]
  );

  const { chip, filtered: filteredInvoices } = useEmployeeFilterFromParams({
    rows: invoices,
    resolveUserName,
    roles: {
      submitter: (i) => i.submittedBy,
      approver: (i) => i.approvedBy,
      'payment-recorder': (i) => i.paymentRecordedBy,
    },
  });

  const totalInvoices = invoices.length;
  const paidInvoices = invoices.filter(
    (i) => i.status === ConstructionInvoiceStatus.PAID
  ).length;
  const pendingInvoices = invoices.filter(
    (i) =>
      i.status === ConstructionInvoiceStatus.PENDING ||
      i.status === ConstructionInvoiceStatus.SENT
  ).length;
  const totalAmount = invoices.reduce((sum, i) => sum + i.totalAmount, 0);

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title="Invoices"
        description="Manage invoices, track payments, and monitor outstanding balances"
        actions={
          <Can config={FINANCE_CREATE_ACCESS}>
            <Button asChild>
              <Link href={routes.finance.invoices.new}>New Invoice</Link>
            </Button>
          </Can>
        }
      />

      {/* Statistics Cards */}
      <StatTileGrid>
        <StatTile
          label="Total Invoices"
          value={totalInvoices}
          icon={FileText}
          hint="all time"
        />
        <StatTile
          label="Paid"
          value={paidInvoices}
          icon={CheckCircle}
          tone="green"
          hint="fully settled"
        />
        <StatTile
          label="Pending / Sent"
          value={pendingInvoices}
          icon={Clock}
          tone="amber"
          hint="awaiting payment"
        />
        <StatTile
          label="Total Value"
          value={formatRupeesShort(totalAmount)}
          icon={DollarSign}
          hint="all invoices"
        />
      </StatTileGrid>

      {chip && <ActiveFilterChip {...chip} />}

      <InvoicesFeature
        invoices={filteredInvoices}
        projects={projects}
        vendors={vendors}
        isLoading={isLoading}
        isError={isError}
      />
    </div>
  );
}

export default function InvoicesPage() {
  return (
    <AccessGate
      config={CONSTRUCTION_INVOICES_ACCESS}
      subject="view construction invoices"
      allowed="roles your organization has given this permission"
      backHref={routes.finance.href}
      backLabel="Back to Finance"
    >
      <InvoicesPageContent />
    </AccessGate>
  );
}
