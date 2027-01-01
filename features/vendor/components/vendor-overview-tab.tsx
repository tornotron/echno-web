'use client';

import { useState } from 'react';
import { toast } from '@/lib/styles/toast-styles';
import { Button } from '@/components/shadcn/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/shadcn/card';
import { Input } from '@/components/shadcn/input';
import { Label } from '@/components/shadcn/label';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/shadcn/dialog';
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/shadcn/select';
import {
  Building2,
  DollarSign,
  Edit,
  Globe,
  Mail,
  MapPin,
  Plus,
  Receipt,
  Trash2,
} from 'lucide-react';
import { PhoneDisplay } from '@/components/shadcn/phone-input';
import {
  useDeleteVendorPaymentTerms,
  useSetVendorPaymentTerms,
  useVendorPaymentTerms,
} from '@tornotron/echno-core/vendor/hooks';
import {
  PAYMENT_TERMS_LABELS,
  PaymentTerms,
  SetVendorPaymentTermsRequest,
  getVendorTypeLabel,
} from '@tornotron/echno-core/vendor/types';
import type {
  Vendor,
  VendorPaymentTermsDetails,
} from '@tornotron/echno-core/vendor/types';
import { VendorStatusBadge } from './vendor-status-badge';
import { VendorField } from './vendor-field';
import {
  DetailField,
  DetailFieldGrid,
  DetailSummary,
} from '@/components/shared/detail-summary';
import { StatTile, StatTileGrid } from '@/components/shared/stat-tiles';
import { useCan } from '@/hooks/use-can';
import {
  VENDOR_DELETE_ACCESS,
  VENDOR_EDIT_ACCESS,
  VENDOR_FINANCIALS_ACCESS,
} from '@/nav/access/roles';
import { formatRupeesShort } from '@/lib/utils/currency';

interface VendorOverviewTabProps {
  vendorId: number;
  vendor: Vendor;
}

export function VendorOverviewTab({
  vendorId,
  vendor,
}: VendorOverviewTabProps) {
  // Payment terms are commercial detail: reading them is
  // `vendors:read-financials`, setting them `vendors:edit` and removing them
  // `vendors:delete`. Passing 0 leaves the query disabled for anyone without
  // the read, and the card below is withheld with it.
  const { allowed: canReadFinancials } = useCan(VENDOR_FINANCIALS_ACCESS);
  const { allowed: canEdit } = useCan(VENDOR_EDIT_ACCESS);
  const { allowed: canDelete } = useCan(VENDOR_DELETE_ACCESS);
  const { data: paymentTerms } = useVendorPaymentTerms(
    canReadFinancials ? vendorId : 0
  );
  const setPaymentTermsMutation = useSetVendorPaymentTerms(vendorId);
  const removePaymentTermsMutation = useDeleteVendorPaymentTerms(vendorId);

  const [ptDialog, setPtDialog] = useState(false);
  const [ptForm, setPtForm] = useState<SetVendorPaymentTermsRequest>({
    paymentTerms: '',
  });
  const [deletePt, setDeletePt] = useState(false);

  function openSetPaymentTerms(existing?: VendorPaymentTermsDetails) {
    setPtForm({
      paymentTerms: existing?.paymentTerms ?? '',
      creditLimit: existing?.creditLimit,
      creditDays: existing?.creditDays,
    });
    setPtDialog(true);
  }

  function submitPaymentTerms() {
    if (!ptForm.paymentTerms) {
      toast.error('Payment terms is required.');
      return;
    }
    setPaymentTermsMutation.mutate(ptForm, {
      onSuccess: () => {
        toast.success('Payment terms saved.');
        setPtDialog(false);
      },
      onError: (err) =>
        toast.error(
          err instanceof Error ? err.message : 'Failed to save payment terms.'
        ),
    });
  }

  const locationParts = [
    vendor.city,
    vendor.state,
    vendor.pincode,
    vendor.country,
  ].filter(Boolean);

  return (
    <>
      <div className="space-y-4 sm:space-y-6">
        <DetailSummary
          title="Company information"
          data-testid="vendor-details"
          facts={[
            { label: 'Contact', value: vendor.contactPerson },
            { label: 'Email', value: vendor.email },
            { label: 'City', value: vendor.city },
          ]}
        >
          <DetailFieldGrid>
            {vendor.type && (
              <DetailField label="Vendor Type" icon={Building2}>
                {getVendorTypeLabel(vendor.type)}
              </DetailField>
            )}
            <DetailField label="Status">
              <VendorStatusBadge status={vendor.status} />
            </DetailField>
            {vendor.contactPerson && (
              <DetailField label="Primary Contact">
                {vendor.contactPerson}
              </DetailField>
            )}
            {vendor.phone && (
              <DetailField label="Phone">
                <PhoneDisplay value={vendor.phone} asLink />
              </DetailField>
            )}
            <DetailField label="Email" icon={Mail}>
              {vendor.email}
            </DetailField>
            {vendor.website && (
              <DetailField label="Website" icon={Globe}>
                <a
                  href={vendor.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline dark:text-blue-400"
                >
                  {vendor.website}
                </a>
              </DetailField>
            )}
            {vendor.address && (
              <DetailField label="Address" icon={MapPin}>
                {vendor.address}
                {locationParts.length > 0 && (
                  <div className="text-sm font-normal text-zinc-500">
                    {locationParts.join(', ')}
                  </div>
                )}
              </DetailField>
            )}
            {vendor.notes && (
              <DetailField
                label="Notes"
                className="sm:col-span-2 lg:col-span-3"
              >
                {vendor.notes}
              </DetailField>
            )}
          </DetailFieldGrid>
        </DetailSummary>

        <StatTileGrid>
          <StatTile
            label="Outstanding"
            icon={DollarSign}
            tone={vendor.totalOutstanding ? 'amber' : 'neutral'}
            value={
              vendor.totalOutstanding
                ? formatRupeesShort(vendor.totalOutstanding)
                : '—'
            }
          />
          <StatTile
            label="Total Purchase"
            value={
              vendor.totalPurchaseValue
                ? formatRupeesShort(vendor.totalPurchaseValue)
                : '—'
            }
          />
          <StatTile
            label="Pending Orders"
            tone={vendor.pendingOrders ? 'amber' : 'neutral'}
            value={vendor.pendingOrders ?? 0}
          />
          <StatTile label="Total Orders" value={vendor.totalOrders ?? 0} />
        </StatTileGrid>

        {/* Payment Terms */}
        {canReadFinancials && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-base">
                <Receipt className="h-4 w-4" /> Payment Terms
              </CardTitle>
              {canEdit && (
                <Button
                  aria-label="Edit payment terms"
                  size="sm"
                  variant="ghost"
                  onClick={() => openSetPaymentTerms(paymentTerms ?? undefined)}
                >
                  {paymentTerms ? (
                    <Edit className="h-3.5 w-3.5" />
                  ) : (
                    <Plus className="h-3.5 w-3.5" />
                  )}
                </Button>
              )}
            </CardHeader>
            <CardContent className="space-y-3">
              {paymentTerms ? (
                <>
                  <VendorField
                    label="Terms"
                    value={
                      PAYMENT_TERMS_LABELS[
                        paymentTerms.paymentTerms as PaymentTerms
                      ] ?? paymentTerms.paymentTerms
                    }
                  />
                  {paymentTerms.creditLimit !== undefined && (
                    <VendorField
                      label="Credit Limit"
                      value={
                        paymentTerms.creditLimit === 0
                          ? 'No limit'
                          : `₹${paymentTerms.creditLimit.toLocaleString()}`
                      }
                    />
                  )}
                  {paymentTerms.creditDays !== undefined && (
                    <VendorField
                      label="Credit Days"
                      value={
                        paymentTerms.creditDays === 0
                          ? 'Immediate payment'
                          : `${paymentTerms.creditDays} days`
                      }
                    />
                  )}
                  {canDelete && (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="w-full text-red-500 hover:text-red-600"
                      onClick={() => setDeletePt(true)}
                    >
                      <Trash2 className="mr-1.5 h-3.5 w-3.5" /> Remove
                    </Button>
                  )}
                </>
              ) : (
                <p className="text-sm text-zinc-400">
                  No payment terms set.{' '}
                  {canEdit && (
                    <button
                      className="text-blue-500 hover:underline"
                      onClick={() => openSetPaymentTerms()}
                    >
                      Set now
                    </button>
                  )}
                </p>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      {/* Payment Terms Dialog */}
      <Dialog open={ptDialog} onOpenChange={setPtDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {paymentTerms ? 'Update Payment Terms' : 'Set Payment Terms'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>
                Payment Terms <span className="text-red-500">*</span>
              </Label>
              <Select
                value={ptForm.paymentTerms}
                onValueChange={(v) =>
                  setPtForm((p) => ({ ...p, paymentTerms: v }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select terms" />
                </SelectTrigger>
                <SelectContent>
                  {Object.values(PaymentTerms).map((t) => (
                    <SelectItem key={t} value={t}>
                      {PAYMENT_TERMS_LABELS[t]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Credit Limit (₹)</Label>
                <Input
                  aria-label="Credit Limit (₹)"
                  type="number"
                  prefix="₹"
                  min={0}
                  value={ptForm.creditLimit ?? ''}
                  onChange={(e) =>
                    setPtForm((p) => ({
                      ...p,
                      creditLimit: e.target.value
                        ? Number(e.target.value)
                        : undefined,
                    }))
                  }
                  placeholder="500000"
                />
              </div>
              <div>
                <Label>Credit Days</Label>
                <Input
                  aria-label="Credit Days"
                  type="number"
                  suffix="days"
                  min={0}
                  value={ptForm.creditDays ?? ''}
                  onChange={(e) =>
                    setPtForm((p) => ({
                      ...p,
                      creditDays: e.target.value
                        ? Number(e.target.value)
                        : undefined,
                    }))
                  }
                  placeholder="30"
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPtDialog(false)}>
              Cancel
            </Button>
            <Button
              onClick={submitPaymentTerms}
              disabled={setPaymentTermsMutation.isPending}
            >
              {setPaymentTermsMutation.isPending ? 'Saving...' : 'Save'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Payment Terms Confirm */}
      <AlertDialog open={deletePt} onOpenChange={setDeletePt}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove payment terms?</AlertDialogTitle>
            <AlertDialogDescription>
              This will remove the payment terms configuration for this vendor.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700"
              onClick={() =>
                removePaymentTermsMutation.mutate(undefined, {
                  onSuccess: () => {
                    toast.success('Payment terms removed.');
                    setDeletePt(false);
                  },
                  onError: (e) =>
                    toast.error(e instanceof Error ? e.message : 'Failed.'),
                })
              }
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
