'use client';

import { use } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { routes } from '@/nav';
import { Card } from '@/components/shadcn/card';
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
      <Card className="gap-0 p-6">
        <div className="sm:divide-border grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-0 sm:divide-x">
          <div className="flex flex-col gap-1 rounded-lg p-3 sm:rounded-none sm:pr-6">
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Total Items
            </p>
            <div className="flex items-center justify-between">
              <p className="text-2xl font-bold tracking-tight text-blue-600 dark:text-blue-400">
                {po.items.length}
              </p>
              <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 dark:bg-blue-950/30">
                <Package className="size-4 text-blue-600 dark:text-blue-400" />
              </div>
            </div>
            <p className="text-xs text-zinc-400 dark:text-zinc-500">
              line items
            </p>
          </div>
          <div className="flex flex-col gap-1 rounded-lg p-3 sm:rounded-none sm:px-6">
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Total Amount
            </p>
            <div className="flex items-center justify-between">
              <p className="text-2xl font-bold tracking-tight text-green-600 dark:text-green-400">
                {po.totalAmount != null && po.totalAmount > 0
                  ? `₹${po.totalAmount.toLocaleString('en-IN')}`
                  : '—'}
              </p>
              <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-green-50 dark:bg-green-950/30">
                <IndianRupee className="size-4 text-green-600 dark:text-green-400" />
              </div>
            </div>
            <p className="text-xs text-zinc-400 dark:text-zinc-500">
              order value
            </p>
          </div>
          <div className="flex flex-col gap-1 rounded-lg p-3 sm:rounded-none sm:px-6">
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Expected Delivery
            </p>
            <div className="flex items-center justify-between">
              <p className="text-2xl font-bold tracking-tight text-orange-600 dark:text-orange-400">
                {po.expectedDeliveryDate
                  ? format(new Date(po.expectedDeliveryDate), 'dd MMM')
                  : '—'}
              </p>
              <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-orange-50 dark:bg-orange-950/30">
                <CalendarDays className="size-4 text-orange-600 dark:text-orange-400" />
              </div>
            </div>
            <p className="text-xs text-zinc-400 dark:text-zinc-500">
              delivery due date
            </p>
          </div>
          <div className="flex flex-col gap-1 rounded-lg p-3 sm:rounded-none sm:pl-6">
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Vendor</p>
            <div className="flex min-w-0 items-center justify-between gap-2">
              <p className="min-w-0 truncate text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
                {po.vendorName}
              </p>
              <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-zinc-100 dark:bg-zinc-800">
                <Building2 className="size-4 text-zinc-600 dark:text-zinc-400" />
              </div>
            </div>
            <p className="text-xs text-zinc-400 dark:text-zinc-500">supplier</p>
          </div>
        </div>
      </Card>

      <POItemsCard po={po} />

      <div className="grid gap-4 md:grid-cols-2">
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
      backHref={routes.resources.href}
      backLabel="Back to Resources"
    >
      <PurchaseOrderDetailPageContent {...props} />
    </AccessGate>
  );
}
