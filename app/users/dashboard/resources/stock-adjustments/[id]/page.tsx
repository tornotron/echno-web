'use client';

import { use, useState } from 'react';

import { useRouter } from 'next/navigation';
import { routes } from '@/nav';
import { format } from 'date-fns';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/shadcn/card';
import { Button } from '@/components/shadcn/button';
import { PageHeader, AccessGate } from '@/components/common';
import { Badge } from '@/components/shadcn/badge';
import { Separator } from '@/components/shadcn/separator';
import {
  Edit,
  Trash2,
  Download,
  Printer,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Loader2,
  CopyPlus,
  Package,
  Calendar,
  User,
  FileText,
  TrendingDown,
  TrendingUp,
  IndianRupee,
  MapPin,
  FolderOpen,
  ExternalLink,
  ArrowLeftRight,
  Settings,
} from 'lucide-react';
import {
  Empty,
  EmptyMedia,
  EmptyHeader,
  EmptyTitle,
  EmptyDescription,
} from '@/components/shadcn/empty';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/shadcn/alert-dialog';
import {
  DetailField,
  DetailFieldGrid,
  DetailSummary,
} from '@/components/shared/detail-summary';
import { StatTile, StatTileGrid } from '@/components/shared/stat-tiles';
import { toast } from '@/lib/styles/toast-styles';
import Link from 'next/link';
import { useUser } from '@tornotron/echno-core/user/hooks';
import { getErrorMessage } from '@tornotron/echno-core';
import { userFilterHref } from '@/hooks/use-employee-filter';
import {
  useStockAdjustment,
  useApproveStockAdjustment,
  useDeleteStockAdjustment,
} from '@/hooks/stock-adjustments';
import { stockAdjustmentApprovalGate } from '@/features/stock-adjustments/approval-gate';
import {
  canRejectStockAdjustment,
  stockAdjustmentAmendmentGate,
} from '@/features/stock-adjustments/decision-gates';
import { RejectStockAdjustment } from '@/features/stock-adjustments/components';
import { userStampLabel } from '@/lib/utils/user-reference';
import { useCan } from '@/hooks/use-can';
import {
  APPROVE_OWN_DOCUMENTS_ACCESS,
  STOCK_ADJUSTMENT_APPROVE_ACCESS,
  STOCK_ADJUSTMENT_DELETE_ACCESS,
  STOCK_ADJUSTMENT_EDIT_ACCESS,
  STOCK_ADJUSTMENT_READ_ACCESS,
  STOCK_ADJUSTMENT_CREATE_ACCESS,
  SITE_TRANSFER_READ_ACCESS,
} from '@/nav/access/roles';
import { Can, GatedLink } from '@/components/common/can';

const handleDownloadPDF = () => {
  toast.success('Downloading stock adjustment report...');
};

const handlePrint = () => {
  globalThis.print();
};

const getStatusBadgeColor = (status: string) => {
  switch (status.toLowerCase()) {
    case 'completed': {
      return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400';
    }
    case 'pending': {
      return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400';
    }
    case 'approved': {
      return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400';
    }
    case 'rejected': {
      return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400';
    }
    default: {
      return 'bg-zinc-100 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-400';
    }
  }
};

function scrollToItems() {
  document
    .querySelector('#adjustment-items')
    ?.scrollIntoView({ behavior: 'smooth' });
}

function StockAdjustmentDetailPageContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const numericId = Number.parseInt(id);
  const { data: adjustment } = useStockAdjustment(numericId);
  const { data: currentUser } = useUser();
  // One permission per backend check on the access matrix: approving and
  // rejecting are `inventory:approve`, deleting `inventory:delete`, editing a
  // draft `inventory:edit`. Approving one's own document also needs the
  // break-glass permission.
  const { allowed: canDecide } = useCan(STOCK_ADJUSTMENT_APPROVE_ACCESS);
  const { allowed: canDelete } = useCan(STOCK_ADJUSTMENT_DELETE_ACCESS);
  const { allowed: canEdit } = useCan(STOCK_ADJUSTMENT_EDIT_ACCESS);
  const { allowed: canApproveOwn } = useCan(APPROVE_OWN_DOCUMENTS_ACCESS);
  const approveAdjustment = useApproveStockAdjustment();
  const deleteAdjustment = useDeleteStockAdjustment();
  const [confirmingApproval, setConfirmingApproval] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  if (!adjustment) {
    return (
      <Empty variant="default">
        <EmptyMedia variant="icon">
          <Settings className="size-6" />
        </EmptyMedia>
        <EmptyHeader>
          <EmptyTitle>Stock adjustment not found</EmptyTitle>
          <EmptyDescription>
            This record may have been deleted or the link is invalid.
          </EmptyDescription>
        </EmptyHeader>
        <Button asChild variant="outline">
          <Link href={routes.resources.stockAdjustments.href}>
            Back to Stock Adjustments
          </Link>
        </Button>
      </Empty>
    );
  }

  const handleEdit = () => {
    router.push(routes.resources.stockAdjustments.detail(id).edit);
  };

  async function handleDelete() {
    try {
      await deleteAdjustment.mutateAsync(numericId);
      toast.success('Stock adjustment deleted');
      router.push(routes.resources.stockAdjustments.href);
    } catch (error) {
      toast.error('Failed to delete stock adjustment', {
        description: getErrorMessage(error),
      });
    }
  }

  async function handleApprove() {
    try {
      await approveAdjustment.mutateAsync(numericId);
      setConfirmingApproval(false);
      toast.success('Stock adjustment approved', {
        description: 'Its lines are posted and the stock balances have moved.',
      });
    } catch (error) {
      setConfirmingApproval(false);
      toast.error('Failed to approve stock adjustment', {
        description: getErrorMessage(error),
      });
    }
  }

  const approval = stockAdjustmentApprovalGate({
    adjustment,
    currentUserId: currentUser?.id,
    canApprove: canDecide,
    canApproveOwn,
  });

  // Only for the action row's own visibility; RejectStockAdjustment applies
  // the same gate itself. Deliberately not gated on who raised the document:
  // self-rejection is allowed, and reusing the approval gate's raiser check
  // here would refuse something the backend permits.
  const canReject = canRejectStockAdjustment({
    adjustment,
    canReject: canDecide,
  });

  // A posted or rejected document refuses update and delete as well, so the
  // Edit and Delete affordances come off it rather than 400ing when pressed.
  const amendment = stockAdjustmentAmendmentGate(adjustment);

  const duplicateHref = `${routes.resources.stockAdjustments.new}?from=${adjustment.id}`;

  // A total over lines with no recorded value would be a different total.
  const totalImpact = adjustment.lineItems.every(
    (item) => item.totalAdjustmentValue !== undefined
  )
    ? adjustment.lineItems.reduce(
        (sum, item) => sum + (item.totalAdjustmentValue ?? 0),
        0
      )
    : undefined;
  const surplusItems = adjustment.lineItems.filter(
    (item) => item.adjustmentQuantity > 0
  ).length;
  const shortageItems = adjustment.lineItems.filter(
    (item) => item.adjustmentQuantity < 0
  ).length;

  // The document this adjustment was raised to answer, if it names one. The
  // pair is written together by the backend, so a half of it is nothing at all
  // and is read as no source rather than as a broken link.
  const sourceTransferId =
    adjustment.sourceDocumentType === 'SITE_TRANSFER'
      ? adjustment.sourceDocumentId
      : undefined;

  return (
    <div className="mx-auto max-w-7xl space-y-4 sm:space-y-6">
      {/* Header */}
      <PageHeader
        title={adjustment.adjustmentNumber}
        description={`Created ${format(adjustment.submittedAt, 'PPP')}`}
        actions={
          amendment.allowed ? (
            <>
              {canEdit && (
                <Button variant="outline" onClick={handleEdit}>
                  <Edit className="mr-2 h-4 w-4" />
                  Edit
                </Button>
              )}
              {canDelete && (
                <Button
                  variant="outline"
                  onClick={() => setConfirmingDelete(true)}
                  disabled={deleteAdjustment.isPending}
                  className="text-red-600 hover:text-red-700"
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  {deleteAdjustment.isPending ? 'Deleting...' : 'Delete'}
                </Button>
              )}
            </>
          ) : (
            amendment.rejected && (
              <Can config={STOCK_ADJUSTMENT_CREATE_ACCESS}>
                <Button variant="outline" asChild>
                  <Link href={duplicateHref}>
                    <CopyPlus className="mr-2 h-4 w-4" />
                    Raise a fresh adjustment
                  </Link>
                </Button>
              </Can>
            )
          )
        }
      />

      {/* Status and Type Badges, with the document actions */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-2">
          <Badge className={getStatusBadgeColor(adjustment.status)}>
            {adjustment.status}
          </Badge>
          <Badge variant="outline">{adjustment.type}</Badge>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={handleDownloadPDF}>
            <Download className="mr-2 h-4 w-4" />
            Download PDF
          </Button>
          <Button variant="outline" size="sm" onClick={handlePrint}>
            <Printer className="mr-2 h-4 w-4" />
            Print Adjustment
          </Button>
        </div>
      </div>

      <DetailSummary
        title="Adjustment details"
        data-testid="stock-adjustment-details"
        facts={[
          {
            label: 'Created by',
            value: userStampLabel(
              adjustment.submittedByName,
              adjustment.submittedBy
            ),
          },
          { label: 'Date', value: format(adjustment.adjustmentDate, 'PPP') },
          {
            label: 'Location',
            value: adjustment.locationName || adjustment.locationId,
          },
          {
            label: 'Project',
            value: adjustment.projectName || adjustment.projectId,
          },
        ]}
      >
        <DetailFieldGrid>
          <DetailField label="Adjustment Number" icon={FileText}>
            {adjustment.adjustmentNumber}
          </DetailField>
          <DetailField label="Adjustment Type" icon={Settings}>
            {adjustment.type}
          </DetailField>
          <DetailField label="Project" icon={FolderOpen}>
            {adjustment.projectName || adjustment.projectId || 'Not set'}
          </DetailField>
          <DetailField label="Storage Location" icon={MapPin}>
            {adjustment.locationName || adjustment.locationId || 'Not set'}
          </DetailField>
          <DetailField label="Adjustment Date" icon={Calendar}>
            {format(adjustment.adjustmentDate, 'PPP')}
          </DetailField>
          <DetailField label="Created By" icon={User}>
            <Link
              href={userFilterHref(
                routes.resources.stockAdjustments.href,
                adjustment.submittedBy,
                'submitter'
              )}
              className="hover:underline"
            >
              {userStampLabel(
                adjustment.submittedByName,
                adjustment.submittedBy
              )}
            </Link>
          </DetailField>
          {adjustment.approvedBy && (
            <DetailField label="Approved By" icon={CheckCircle2}>
              <Link
                href={userFilterHref(
                  routes.resources.stockAdjustments.href,
                  adjustment.approvedBy,
                  'approver'
                )}
                className="hover:underline"
              >
                {userStampLabel(
                  adjustment.approvedByName,
                  adjustment.approvedBy
                )}
              </Link>
            </DetailField>
          )}
          {adjustment.approvedAt && (
            <DetailField label="Approved Date" icon={Calendar}>
              {format(adjustment.approvedAt, 'PPP')}
            </DetailField>
          )}
          <DetailField label="Created Date" icon={Calendar}>
            {format(adjustment.submittedAt, 'PPP')}
          </DetailField>
          <DetailField label="Last Updated" icon={Calendar}>
            {format(adjustment.updatedAt, 'PPP')}
          </DetailField>
        </DetailFieldGrid>
      </DetailSummary>

      <StatTileGrid>
        <StatTile
          label="Total Items"
          icon={Package}
          value={adjustment.lineItems.length}
          onClick={scrollToItems}
        />
        <StatTile
          label="Shortage Items"
          icon={TrendingDown}
          tone={shortageItems > 0 ? 'red' : 'neutral'}
          value={shortageItems}
          onClick={scrollToItems}
        />
        <StatTile
          label="Surplus Items"
          icon={TrendingUp}
          tone={surplusItems > 0 ? 'green' : 'neutral'}
          value={surplusItems}
          onClick={scrollToItems}
        />
        <StatTile
          label="Net Impact"
          icon={IndianRupee}
          tone={
            (totalImpact ?? 0) > 0
              ? 'green'
              : (totalImpact ?? 0) < 0
                ? 'red'
                : 'neutral'
          }
          value={
            totalImpact === undefined
              ? '—'
              : `${totalImpact > 0 ? '+' : ''}₹${totalImpact.toLocaleString()}`
          }
        />
      </StatTileGrid>

      {/* The refusal, which is the whole point of rejecting rather than deleting. */}
      {amendment.rejected && (
        <Card className="border-red-200 dark:border-red-900/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base text-red-700 dark:text-red-400">
              <XCircle className="h-5 w-5" />
              Rejected
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="text-zinc-900 dark:text-zinc-100">
              {adjustment.rejectionReason || 'No reason was recorded.'}
            </div>
            <div className="text-zinc-500 dark:text-zinc-400">
              {adjustment.rejectedBy ? (
                <>
                  Rejected by{' '}
                  {/*
                    A user id, like submittedBy and approvedBy two cards down,
                    and unlike physicalCountBy on the same document, which comes
                    off the creation payload and is an employee id.
                  */}
                  <Link
                    href={userFilterHref(
                      routes.resources.stockAdjustments.href,
                      adjustment.rejectedBy,
                      'rejecter'
                    )}
                    className="hover:underline"
                  >
                    {userStampLabel(
                      adjustment.rejectedByName,
                      adjustment.rejectedBy
                    )}
                  </Link>
                </>
              ) : (
                'Rejected'
              )}
              {adjustment.rejectedAt &&
                ` on ${format(adjustment.rejectedAt, 'PPP')}`}
              . No stock moved.
            </div>
          </CardContent>
        </Card>
      )}

      {/* Why Edit and Delete are not on a decided document. */}
      {!amendment.allowed && amendment.reason && (
        <p className="flex items-start gap-2 text-sm text-zinc-500 dark:text-zinc-400">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {amendment.reason}
        </p>
      )}

      {/* Approval. Posts the lines to the stock ledger and moves the balances. */}
      {(approval.visible || canReject) && (
        <div className="mb-6 space-y-2">
          <div className="flex flex-wrap gap-2">
            {approval.visible && (
              <Button
                onClick={() => setConfirmingApproval(true)}
                disabled={!approval.enabled || approveAdjustment.isPending}
              >
                {approveAdjustment.isPending ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="mr-2 h-4 w-4" />
                )}
                Approve Adjustment
              </Button>
            )}
            {/*
              Offered even where approval is not. The reasons approval is
              refused (the caller raised it, no project, no lines, a line with
              no material) are all reasons a document deserves refusing, and a
              rejection posts nothing that any of them would make invalid.
            */}
            <RejectStockAdjustment
              adjustment={adjustment}
              canDecide={canDecide}
            />
          </div>
          {approval.reason && (
            <p className="flex items-start gap-2 text-sm text-zinc-500 dark:text-zinc-400">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              {approval.reason}
            </p>
          )}
          {approval.enabled && approval.selfApproval && (
            <p className="flex items-start gap-2 text-sm text-amber-600 dark:text-amber-400">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              You raised this adjustment. Approving it yourself is allowed under
              the system administrator role and is recorded as a self-approval
              on the ledger entries.
            </p>
          )}
        </div>
      )}

      <AlertDialog
        open={confirmingApproval}
        onOpenChange={setConfirmingApproval}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Approve stock adjustment</AlertDialogTitle>
            <AlertDialogDescription>
              Approve <strong>{adjustment.adjustmentNumber}</strong>? Each line
              is posted to the stock ledger and the balance for its material
              moves to the counted figure. This runs once: the document is
              frozen afterwards, and a mistake is corrected by raising another
              adjustment.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={approveAdjustment.isPending}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleApprove}
              disabled={approveAdjustment.isPending}
            >
              {approveAdjustment.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Approve and post
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={confirmingDelete} onOpenChange={setConfirmingDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete stock adjustment</AlertDialogTitle>
            <AlertDialogDescription>
              Delete <strong>{adjustment.adjustmentNumber}</strong>? This cannot
              be undone. A document already posted to the ledger cannot be
              deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteAdjustment.isPending}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleteAdjustment.isPending}
            >
              {deleteAdjustment.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Adjustment Items */}
      <Card id="adjustment-items">
        <CardHeader>
          <CardTitle>Adjustment Items</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {adjustment.lineItems.map((item, index) => (
              <div key={item.id} className="space-y-3 rounded-lg border p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="font-semibold text-zinc-900 dark:text-zinc-100">
                      {index + 1}. {item.description}
                    </div>
                    <div className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                      {item.reason}
                    </div>
                  </div>
                  <Badge
                    className={
                      item.adjustmentQuantity > 0
                        ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                        : item.adjustmentQuantity < 0
                          ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                          : 'bg-zinc-100 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-400'
                    }
                  >
                    {item.adjustmentQuantity > 0 ? '+' : ''}
                    {item.adjustmentQuantity} {item.unit}
                  </Badge>
                </div>

                <Separator />

                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div>
                    <div className="text-zinc-500 dark:text-zinc-400">
                      System Quantity
                    </div>
                    <div className="font-medium text-zinc-900 dark:text-zinc-100">
                      {item.systemQuantity} {item.unit}
                    </div>
                  </div>
                  <div>
                    <div className="text-zinc-500 dark:text-zinc-400">
                      Physical Quantity
                    </div>
                    <div className="font-medium text-zinc-900 dark:text-zinc-100">
                      {item.physicalQuantity} {item.unit}
                    </div>
                  </div>
                  <div>
                    <div className="text-zinc-500 dark:text-zinc-400">
                      Unit Value
                    </div>
                    <div className="font-medium text-zinc-900 dark:text-zinc-100">
                      {item.unitValue === undefined
                        ? '—'
                        : `₹${item.unitValue.toLocaleString()}`}
                    </div>
                  </div>
                </div>

                <Separator />

                <div className="flex items-center justify-between">
                  <span className="text-sm text-zinc-500 dark:text-zinc-400">
                    Financial Impact:
                  </span>
                  <span
                    className={`font-semibold ${
                      (item.totalAdjustmentValue ?? 0) > 0
                        ? 'text-green-600 dark:text-green-400'
                        : (item.totalAdjustmentValue ?? 0) < 0
                          ? 'text-red-600 dark:text-red-400'
                          : 'text-zinc-900 dark:text-zinc-100'
                    }`}
                  >
                    {item.totalAdjustmentValue === undefined
                      ? '—'
                      : `${item.totalAdjustmentValue > 0 ? '+' : ''}₹${item.totalAdjustmentValue.toLocaleString()}`}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <Separator className="my-6" />

          {/* Total Impact */}
          <div className="flex items-center justify-between">
            <span className="font-semibold text-zinc-900 dark:text-zinc-100">
              Total Financial Impact:
            </span>
            <span
              className={`text-xl font-bold ${
                (totalImpact ?? 0) > 0
                  ? 'text-green-600 dark:text-green-400'
                  : (totalImpact ?? 0) < 0
                    ? 'text-red-600 dark:text-red-400'
                    : 'text-zinc-900 dark:text-zinc-100'
              }`}
            >
              {totalImpact === undefined
                ? '—'
                : `${totalImpact > 0 ? '+' : ''}₹${totalImpact.toLocaleString()}`}
            </span>
          </div>
        </CardContent>
      </Card>
      {/* Why the stock is being corrected */}
      <Card>
        <CardHeader>
          <CardTitle>Reason</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="font-medium text-zinc-900 dark:text-zinc-100">
            {adjustment.primaryReason}
          </div>
          {adjustment.notes && (
            <>
              <Separator />
              <div>
                <div className="mb-1 text-sm text-zinc-500 dark:text-zinc-400">
                  Notes
                </div>
                <div className="text-zinc-900 dark:text-zinc-100">
                  {adjustment.notes}
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* What this adjustment was raised to answer */}
      {sourceTransferId && (
        <Card>
          <CardHeader>
            <CardTitle>Closes a site transfer</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-lg border border-blue-200 bg-blue-50 p-4 dark:border-blue-900/50 dark:bg-blue-950/20">
              <div className="mb-2 flex items-center gap-2">
                <ArrowLeftRight className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                <span className="font-semibold text-blue-900 dark:text-blue-100">
                  Raised against site transfer #{sourceTransferId}
                </span>
              </div>
              <div className="text-sm text-blue-700 dark:text-blue-300">
                That transfer arrived short and left a quantity accounted for at
                neither site. It writes no loss movement of its own, so this
                document is what settles the difference, and the transfer shows
                it as its answer.
              </div>
            </div>

            <Separator />

            <div className="grid grid-cols-2 gap-4">
              {adjustment.costImpact !== undefined &&
                adjustment.costImpact !== null && (
                  <div>
                    <div className="text-sm text-zinc-500 dark:text-zinc-400">
                      Cost Impact
                    </div>
                    <div
                      className={`font-semibold ${
                        adjustment.costImpact > 0
                          ? 'text-green-600 dark:text-green-400'
                          : adjustment.costImpact < 0
                            ? 'text-red-600 dark:text-red-400'
                            : 'text-zinc-900 dark:text-zinc-100'
                      }`}
                    >
                      {adjustment.costImpact > 0 ? '+' : ''}₹
                      {adjustment.costImpact.toLocaleString()}
                    </div>
                  </div>
                )}
              <div>
                <div className="text-sm text-zinc-500 dark:text-zinc-400">
                  Financially Processed
                </div>
                <div>
                  {adjustment.isFinanciallyProcessed ? (
                    <Badge className="bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400">
                      <CheckCircle2 className="mr-1 h-3 w-3" />
                      Yes
                    </Badge>
                  ) : (
                    <Badge className="bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400">
                      <AlertCircle className="mr-1 h-3 w-3" />
                      Pending
                    </Badge>
                  )}
                </div>
              </div>
            </div>

            <Separator />

            <div>
              <GatedLink
                config={SITE_TRANSFER_READ_ACCESS}
                href={routes.resources.transfers.detail(sourceTransferId).href}
              >
                <Button className="w-full" variant="outline">
                  <ExternalLink className="mr-2 h-4 w-4" />
                  Open the site transfer
                </Button>
              </GatedLink>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default function StockAdjustmentDetailPage(
  props: Parameters<typeof StockAdjustmentDetailPageContent>[0]
) {
  return (
    <AccessGate
      config={STOCK_ADJUSTMENT_READ_ACCESS}
      subject="view stock adjustments"
      allowed="roles your organization has given this permission"
      backHref={routes.resources.href}
      backLabel="Back to Resources"
    >
      <StockAdjustmentDetailPageContent {...props} />
    </AccessGate>
  );
}
