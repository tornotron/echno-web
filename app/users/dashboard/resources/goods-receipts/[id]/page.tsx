'use client';

import { StatTile, StatTileGrid } from '@/components/shared/stat-tiles';
import { use } from 'react';
import Link from 'next/link';
import { routes } from '@/nav';
import {
  Empty,
  EmptyMedia,
  EmptyHeader,
  EmptyTitle,
  EmptyDescription,
} from '@/components/shadcn/empty';
import { Button } from '@/components/shadcn/button';
import { PageHeader } from '@/components/common';
import { Badge } from '@/components/shadcn/badge';
import {
  Loader2,
  Receipt,
  Building2,
  Package,
  CalendarDays,
  IndianRupee,
  AlertCircle,
} from 'lucide-react';
import { format } from 'date-fns';
import { useGRN } from '@tornotron/echno-core/grn/hooks';
import {
  GRNItemsCard,
  GRNReceiptInfoCard,
  GRNVendorPOCard,
} from '@/features/grn/components';
import {
  ReversalControls,
  ReversalNotice,
  ReversedBadge,
} from '@/features/document-reversals/components';
import { ReversibleDocumentType } from '@tornotron/echno-core/document-reversals/types';
import { AccessGate } from '@/components/common/access-gate';
import { GOODS_RECEIPTS_READ_ACCESS } from '@/nav/access/roles';

function GRNDetailPageContent({ params }: { params: Promise<{ id: string }> }) {
  const { id: rawId } = use(params);
  const id = Number(rawId);
  const { data: grn, isLoading } = useGRN(id);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <Loader2 className="mx-auto mb-4 h-12 w-12 animate-spin text-zinc-400" />
          <p className="text-zinc-600 dark:text-zinc-400">Loading GRN...</p>
        </div>
      </div>
    );
  }

  if (!grn) {
    return (
      <Empty variant="default">
        <EmptyMedia variant="icon">
          <Receipt className="size-6" />
        </EmptyMedia>
        <EmptyHeader>
          <EmptyTitle>GRN not found</EmptyTitle>
          <EmptyDescription>
            This record may have been deleted or the link is invalid.
          </EmptyDescription>
        </EmptyHeader>
        <Button asChild variant="outline">
          <Link href={routes.resources.goodsReceipts.href}>Back to GRNs</Link>
        </Button>
      </Empty>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <PageHeader
        title={grn.grnNumber}
        description={
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline" className="text-xs">
              Goods Received Note
            </Badge>
            <ReversedBadge reversalId={grn.reversalId} />
            {grn.purchaseOrderNumber && (
              <Badge variant="outline" className="text-xs">
                PO: {grn.purchaseOrderNumber}
              </Badge>
            )}
            <span className="text-muted-foreground text-sm">
              Received {format(new Date(grn.receivedOn), 'MMM dd, yyyy')}
            </span>
          </div>
        }
        actions={
          <ReversalControls
            documentType={ReversibleDocumentType.goodsReceivedNote}
            documentId={grn.id}
            documentLabel={`goods received note ${grn.grnNumber}`}
          />
        }
      />

      <ReversalNotice
        documentType={ReversibleDocumentType.goodsReceivedNote}
        documentId={grn.id}
      />

      {/* Immutability notice */}
      <div className="flex items-start gap-3 rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800 dark:border-blue-800 dark:bg-blue-900/20 dark:text-blue-300">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
        <span>
          A GRN cannot be edited once created; the stock and the linked order
          were updated when it was filed. A receipt booked wrongly is reversed
          with approval, never deleted: the person who filed it asks, and the
          stock goes back where it was.
        </span>
      </div>

      {/* Key Metrics */}
      <StatTileGrid>
        <StatTile
          label="Total Items"
          value={grn.items.length}
          icon={Package}
          tone="blue"
          hint="received"
        />
        <StatTile
          label="Invoice Amount"
          value={
            grn.invoiceAmount == null
              ? '—'
              : `₹${grn.invoiceAmount.toLocaleString('en-IN')}`
          }
          icon={IndianRupee}
          tone="green"
          hint="billed amount"
        />
        <StatTile
          label="Received On"
          value={format(new Date(grn.receivedOn), 'dd MMM')}
          icon={CalendarDays}
          tone="blue"
          hint="receipt date"
        />
        <StatTile
          label="Vendor"
          value={grn.vendorName}
          icon={Building2}
          hint="supplier"
        />
      </StatTileGrid>

      <GRNItemsCard grn={grn} />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <GRNReceiptInfoCard grn={grn} />
        <GRNVendorPOCard grn={grn} />
      </div>
    </div>
  );
}

export default function GRNDetailPage(
  props: React.ComponentProps<typeof GRNDetailPageContent>
) {
  return (
    <AccessGate
      config={GOODS_RECEIPTS_READ_ACCESS}
      subject="view goods receipts"
      allowed="roles your organization has given this permission"
      backHref={routes.href}
      backLabel="Back to Home"
    >
      <GRNDetailPageContent {...props} />
    </AccessGate>
  );
}
