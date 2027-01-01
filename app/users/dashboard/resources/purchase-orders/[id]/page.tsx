'use client';

import { StatTile, StatTileGrid } from '@/components/shared/stat-tiles';
import { use } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/shadcn/dropdown-menu';
import {
  Loader2,
  Package,
  CalendarDays,
  Building2,
  IndianRupee,
  FolderOpen,
  ChevronDown,
  ClipboardList,
  ShoppingCart,
} from 'lucide-react';
import { format } from 'date-fns';
import { usePurchaseOrder } from '@tornotron/echno-core/purchase-orders/hooks';
import {
  purchaseOrderStatusLabels,
  purchaseOrderStatusBadgeColors,
} from '@tornotron/echno-core/purchase-orders/types';
import {
  POItemsCard,
  POInfoCard,
  PORemarksCard,
} from '@/features/purchase-orders/components';
import {
  ReversalControls,
  ReversalNotice,
  ReversedBadge,
} from '@/features/document-reversals/components';
import { ReversibleDocumentType } from '@tornotron/echno-core/document-reversals/types';
import { AccessGate } from '@/components/common/access-gate';
import {
  PURCHASE_ORDERS_READ_ACCESS,
  GOODS_RECEIPTS_CREATE_ACCESS,
} from '@/nav/access/roles';
import { Can } from '@/components/common/can';

function PurchaseOrderDetailPageContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: rawId } = use(params);
  const id = Number(rawId);
  const router = useRouter();

  const { data: po, isLoading } = usePurchaseOrder(id);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <Loader2 className="mx-auto mb-4 h-12 w-12 animate-spin text-zinc-400" />
          <p className="text-zinc-600 dark:text-zinc-400">
            Loading purchase order...
          </p>
        </div>
      </div>
    );
  }

  if (!po) {
    return (
      <Empty variant="default">
        <EmptyMedia variant="icon">
          <ShoppingCart className="size-6" />
        </EmptyMedia>
        <EmptyHeader>
          <EmptyTitle>Purchase order not found</EmptyTitle>
          <EmptyDescription>
            This record may have been deleted or the link is invalid.
          </EmptyDescription>
        </EmptyHeader>
        <Button asChild variant="outline">
          <Link href={routes.resources.purchaseOrders.href}>
            Back to Purchase Orders
          </Link>
        </Button>
      </Empty>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <PageHeader
        title={po.poNumber}
        description={
          <div className="flex flex-wrap items-center gap-2">
            <Badge className={purchaseOrderStatusBadgeColors[po.status]}>
              {purchaseOrderStatusLabels[po.status]}
            </Badge>
            <ReversedBadge reversalId={po.reversalId} />
            {po.indentNumber && (
              <Badge variant="outline" className="text-xs">
                <FolderOpen className="mr-1 h-3 w-3" />
                {po.indentNumber}
              </Badge>
            )}
            <span className="text-muted-foreground text-sm">
              Created {format(new Date(po.createdAt), 'MMM dd, yyyy')}
            </span>
          </div>
        }
        actions={
          <>
            <ReversalControls
              documentType={ReversibleDocumentType.purchaseOrder}
              documentId={po.id}
              documentLabel={`purchase order ${po.poNumber}`}
              movesStock={false}
            />
            <Can config={GOODS_RECEIPTS_CREATE_ACCESS}>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm">
                    Actions <ChevronDown className="ml-1.5 h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    className="gap-2"
                    onClick={() =>
                      router.push(
                        `${routes.resources.goodsReceipts.new}?fromPO=${id}`
                      )
                    }
                  >
                    <ClipboardList className="h-4 w-4" />
                    Create GRN
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </Can>
          </>
        }
      />

      <ReversalNotice
        documentType={ReversibleDocumentType.purchaseOrder}
        documentId={po.id}
      />

      {/* Key Metrics */}
      <StatTileGrid>
        <StatTile
          label="Total Items"
          value={po.items.length}
          icon={Package}
          tone="blue"
          hint="line items"
        />
        <StatTile
          label="Total Amount"
          value={
            po.totalAmount != null && po.totalAmount > 0
              ? `₹${po.totalAmount.toLocaleString('en-IN')}`
              : '—'
          }
          icon={IndianRupee}
          tone="green"
          hint="order value"
        />
        <StatTile
          label="Expected Delivery"
          value={
            po.expectedDeliveryDate
              ? format(new Date(po.expectedDeliveryDate), 'dd MMM')
              : '—'
          }
          icon={CalendarDays}
          tone="blue"
          hint="delivery due date"
        />
        <StatTile
          label="Vendor"
          value={po.vendorName}
          icon={Building2}
          hint="supplier"
        />
      </StatTileGrid>

      <POItemsCard po={po} />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <POInfoCard po={po} />
        <PORemarksCard po={po} />
      </div>

      <div className="rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800 dark:border-blue-800 dark:bg-blue-900/20 dark:text-blue-300">
        After recording a GRN for this PO, remember to manually update the PO
        status to &quot;Partially Received&quot; or &quot;Fully Received&quot;.
      </div>
    </div>
  );
}

export default function PurchaseOrderDetailPage(
  props: React.ComponentProps<typeof PurchaseOrderDetailPageContent>
) {
  return (
    <AccessGate
      config={PURCHASE_ORDERS_READ_ACCESS}
      subject="view purchase orders"
      allowed="roles your organization has given this permission"
      backHref={routes.href}
      backLabel="Back to Home"
    >
      <PurchaseOrderDetailPageContent {...props} />
    </AccessGate>
  );
}
