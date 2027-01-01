'use client';

import { StatTile, StatTileGrid } from '@/components/shared/stat-tiles';
import { use, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { routes } from '@/nav';
import { employeeFilterHref } from '@/hooks/use-employee-filter';
import {
  Empty,
  EmptyMedia,
  EmptyErrorMedia,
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
  Trash2,
  Package,
  CalendarDays,
  User,
  Hash,
  FolderOpen,
  ChevronDown,
  ShoppingCart,
  ArrowRightLeft,
  ClipboardList,
} from 'lucide-react';
import { format } from 'date-fns';
import {
  useIndent,
  useDeleteIndent,
} from '@tornotron/echno-core/indents/hooks';
import { toast } from '@/lib/styles/toast-styles';
import {
  indentStatusLabels,
  indentStatusBadgeColors,
} from '@tornotron/echno-core/indents/types';
import {
  DeleteIndentDialog,
  IndentItemsCard,
  IndentInfoCard,
  IndentRemarksCard,
} from '@/features/indents/components';
import { AccessGate } from '@/components/common/access-gate';
import {
  INDENTS_READ_ACCESS,
  PURCHASE_ORDERS_CREATE_ACCESS,
  SITE_TRANSFER_CREATE_ACCESS,
} from '@/nav/access/roles';
import { useCan } from '@/hooks/use-can';

function IndentDetailPageContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: rawId } = use(params);
  const id = Number(rawId);
  const router = useRouter();
  const { allowed: canRaiseOrder } = useCan(PURCHASE_ORDERS_CREATE_ACCESS);
  const { allowed: canRaiseTransfer } = useCan(SITE_TRANSFER_CREATE_ACCESS);

  const { data: indent, isLoading, isError } = useIndent(id);
  const { mutate: deleteIndent, isPending: isDeleting } = useDeleteIndent();
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <Loader2 className="mx-auto mb-4 h-12 w-12 animate-spin text-zinc-400" />
          <p className="text-zinc-600 dark:text-zinc-400">Loading indent...</p>
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <Empty variant="default">
        <EmptyErrorMedia>
          <ClipboardList className="size-6" />
        </EmptyErrorMedia>
        <EmptyHeader>
          <EmptyTitle>Failed to load indent</EmptyTitle>
          <EmptyDescription>An unexpected error occurred.</EmptyDescription>
        </EmptyHeader>
        <Button asChild variant="outline">
          <Link href={routes.resources.indents.href}>Back to Indents</Link>
        </Button>
      </Empty>
    );
  }

  if (!indent) {
    return (
      <Empty variant="default">
        <EmptyMedia variant="icon">
          <ClipboardList className="size-6" />
        </EmptyMedia>
        <EmptyHeader>
          <EmptyTitle>Indent not found</EmptyTitle>
          <EmptyDescription>
            This record may have been deleted or the link is invalid.
          </EmptyDescription>
        </EmptyHeader>
        <Button asChild variant="outline">
          <Link href={routes.resources.indents.href}>Back to Indents</Link>
        </Button>
      </Empty>
    );
  }

  const convertedCount = indent.items.filter(
    (it) => it.convertedToPurchaseOrder
  ).length;

  return (
    <div className="space-y-4 sm:space-y-6">
      <DeleteIndentDialog
        open={showDeleteDialog}
        onOpenChange={setShowDeleteDialog}
        indentNumber={indent.indentNumber}
        onConfirm={() =>
          deleteIndent(id, {
            onSuccess: () => {
              toast.success('Indent deleted.');
              router.push(routes.resources.indents.href);
            },
            onError: (err) =>
              toast.error(
                err instanceof Error ? err.message : 'Failed to delete indent.'
              ),
          })
        }
        isPending={isDeleting}
      />

      {/* Header */}
      <PageHeader
        title={indent.indentNumber}
        description={
          <div className="flex flex-wrap items-center gap-2">
            <Badge className={indentStatusBadgeColors[indent.status]}>
              {indentStatusLabels[indent.status]}
            </Badge>
            {indent.projectName && (
              <Badge variant="outline" className="text-xs">
                <FolderOpen className="mr-1 h-3 w-3" />
                {indent.projectName}
              </Badge>
            )}
            <span className="text-muted-foreground text-sm">
              Created {format(new Date(indent.createdAt), 'MMM dd, yyyy')}
            </span>
          </div>
        }
        actions={
          <>
            {(canRaiseOrder || canRaiseTransfer) && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm">
                    Actions <ChevronDown className="ml-1.5 h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {canRaiseOrder && (
                    <DropdownMenuItem
                      className="gap-2"
                      onClick={() =>
                        router.push(
                          `${routes.resources.purchaseOrders.new}?fromIndent=${id}`
                        )
                      }
                    >
                      <ShoppingCart className="h-4 w-4" />
                      Create Purchase Order
                    </DropdownMenuItem>
                  )}
                  {canRaiseTransfer && (
                    <DropdownMenuItem
                      className="gap-2"
                      onClick={() =>
                        router.push(
                          `${routes.resources.transfers.new}?fromIndent=${id}`
                        )
                      }
                    >
                      <ArrowRightLeft className="h-4 w-4" />
                      Initiate Site Transfer
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
            <Button
              variant="destructive"
              size="sm"
              aria-label="Delete indent"
              onClick={() => setShowDeleteDialog(true)}
              disabled={isDeleting}
            >
              {isDeleting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Trash2 className="h-4 w-4" />
              )}
            </Button>
          </>
        }
      />

      {/* Key Metrics */}
      <StatTileGrid>
        <StatTile
          label="Total Items"
          value={indent.items.length}
          icon={Package}
          tone="blue"
          hint="requested"
        />
        <StatTile
          label="Converted to PO"
          value={convertedCount}
          icon={Hash}
          tone="green"
          hint="items ordered"
        />
        <StatTile
          label="Expected On"
          value={
            indent.expectedOn
              ? format(new Date(indent.expectedOn), 'dd MMM')
              : '—'
          }
          icon={CalendarDays}
          tone="blue"
          hint="required by"
        />
        <StatTile
          label="Created By"
          value={
            indent.createdBy?.id ? (
              <Link
                href={employeeFilterHref(
                  routes.resources.indents.href,
                  indent.createdBy.id,
                  'creator'
                )}
                className="hover:underline"
              >
                {indent.createdBy.name}
              </Link>
            ) : (
              indent.createdBy?.name
            )
          }
          icon={User}
          hint="requested by"
        />
      </StatTileGrid>

      <IndentItemsCard indentId={id} items={indent.items} />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <IndentInfoCard indent={indent} />
        <IndentRemarksCard indent={indent} />
      </div>
    </div>
  );
}

export default function IndentDetailPage(
  props: React.ComponentProps<typeof IndentDetailPageContent>
) {
  return (
    <AccessGate
      config={INDENTS_READ_ACCESS}
      subject="view indents"
      allowed="roles your organization has given this permission"
      backHref={routes.href}
      backLabel="Back to Home"
    >
      <IndentDetailPageContent {...props} />
    </AccessGate>
  );
}
