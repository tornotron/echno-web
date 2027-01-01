'use client';

import { StatTile, StatTileGrid } from '@/components/shared/stat-tiles';
import { useMemo } from 'react';
import { useReceipts } from '@/hooks/receipts';
import { useProjects } from '@tornotron/echno-core/project/hooks';
import { PageHeader, ActiveFilterChip } from '@/components/common';
import { useEmployeeFilterFromParams } from '@/hooks/use-employee-filter';
import { Button } from '@/components/shadcn/button';
import { Receipt as ReceiptIcon, DollarSign, FileText } from 'lucide-react';
import Link from 'next/link';
import { routes } from '@/nav';
import { ReceiptStatus } from '@/types/finance/receipt';
import { ReceiptsTable } from '@/features/receipts';
import { Can } from '@/components/common/can';
import { EXPENSE_CREATE_ACCESS } from '@/nav/access/roles';
import { formatRupeesShort } from '@/lib/utils/currency';

export default function ReceiptsPage() {
  const { data: receipts = [], isLoading, isError } = useReceipts();
  const { data: projects = [] } = useProjects();

  const { chip, filtered: filteredReceipts } = useEmployeeFilterFromParams({
    rows: receipts,
    roles: {
      issuer: (rec) => rec.issuedBy,
      creator: (rec) => rec.createdBy,
    },
  });

  const projectById = useMemo(() => {
    const m = new Map<number, { projectName: string }>();
    for (const p of projects) m.set(p.id, p);
    return m;
  }, [projects]);

  const totalReceipts = receipts.length;
  const issuedReceipts = receipts.filter(
    (r) => r.status === ReceiptStatus.issued
  ).length;
  const draftReceipts = receipts.filter(
    (r) => r.status === ReceiptStatus.draft
  ).length;
  const totalAmount = receipts
    .filter((r) => r.status === ReceiptStatus.issued)
    .reduce((sum, r) => sum + (r.amount ?? 0), 0);

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title="Receipts"
        description="Track and manage all financial receipts"
        actions={
          <Can config={EXPENSE_CREATE_ACCESS}>
            <Button asChild>
              <Link href={routes.finance.receipts.new}>New Receipt</Link>
            </Button>
          </Can>
        }
      />

      {/* Statistics Cards */}
      <StatTileGrid>
        <StatTile
          label="Total Receipts"
          value={totalReceipts}
          icon={ReceiptIcon}
          hint="all time"
        />
        <StatTile
          label="Issued"
          value={issuedReceipts}
          icon={FileText}
          tone="green"
          hint="active receipts"
        />
        <StatTile
          label="Drafts"
          value={draftReceipts}
          icon={FileText}
          tone="amber"
          hint="pending issue"
        />
        <StatTile
          label="Total Amount"
          value={formatRupeesShort(totalAmount)}
          icon={DollarSign}
          hint="issued receipts"
        />
      </StatTileGrid>

      {chip && <ActiveFilterChip {...chip} />}

      <ReceiptsTable
        receipts={filteredReceipts}
        isLoading={isLoading}
        isError={isError}
        projectById={projectById}
      />
    </div>
  );
}
