'use client';

import { use } from 'react';
import { routes } from '@/nav';
import Link from 'next/link';
import { Button } from '@/components/shadcn/button';
import { Badge } from '@/components/shadcn/badge';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/shadcn/tabs';
import { Edit, Building2, Loader2 } from 'lucide-react';
import { PageHeader, AccessGate } from '@/components/common';
import {
  Empty,
  EmptyErrorMedia,
  EmptyHeader,
  EmptyTitle,
  EmptyDescription,
} from '@/components/shadcn/empty';
import {
  useVendor,
  useVendorBankAccounts,
  useVendorContacts,
} from '@tornotron/echno-core/vendor/hooks';
import { getVendorTypeLabel } from '@tornotron/echno-core/vendor/types';
import {
  VendorStatusBadge,
  VendorOverviewTab,
  VendorContactsTab,
  VendorBankingTab,
  VendorTaxTab,
} from '@/features/vendor';
import { useCan } from '@/hooks/use-can';
import {
  VENDOR_EDIT_ACCESS,
  VENDOR_FINANCIALS_ACCESS,
  VENDOR_READ_ACCESS,
} from '@/nav/access/roles';

interface PageProps {
  params: Promise<{ id: string }>;
}

function VendorDetailPageContent({ params }: PageProps) {
  const { id } = use(params);
  const vendorId = Number(id);

  const isValidId = Number.isFinite(vendorId) && vendorId > 0;

  const { data: vendor, isLoading, isError, error } = useVendor(vendorId);
  // Fetched here only for tab badge counts — tab components re-use the same cache
  const { data: contacts = [] } = useVendorContacts(vendorId);
  // The commercial detail on a vendor (bank accounts, tax identifiers,
  // payment terms) is `vendors:read-financials` on the access matrix, and
  // changing the vendor `vendors:edit`; anyone who reads the register sees
  // it and the contacts. Passing 0 leaves the query disabled rather than
  // fetching a 403.
  const { allowed: canReadFinancials } = useCan(VENDOR_FINANCIALS_ACCESS);
  const { allowed: canEdit } = useCan(VENDOR_EDIT_ACCESS);
  const { data: bankAccounts = [] } = useVendorBankAccounts(
    canReadFinancials ? vendorId : 0
  );

  if (!isValidId) {
    return (
      <Empty variant="default">
        <EmptyErrorMedia>
          <Building2 className="size-6" />
        </EmptyErrorMedia>
        <EmptyHeader>
          <EmptyTitle>Invalid vendor</EmptyTitle>
          <EmptyDescription>
            &quot;{id}&quot; is not a valid vendor identifier.
          </EmptyDescription>
        </EmptyHeader>
        <Button asChild>
          <Link href={routes.thirdParty.vendors.href}>Back to Vendors</Link>
        </Button>
      </Empty>
    );
  }

  if (isLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-zinc-400" />
      </div>
    );
  }

  if (isError || !vendor) {
    return (
      <Empty variant="default">
        <EmptyErrorMedia>
          <Building2 className="size-6" />
        </EmptyErrorMedia>
        <EmptyHeader>
          <EmptyTitle>Vendor not found</EmptyTitle>
          <EmptyDescription>
            {isError && error instanceof Error
              ? error.message
              : `Vendor #${id} could not be found.`}
          </EmptyDescription>
        </EmptyHeader>
        <Button asChild>
          <Link href={routes.thirdParty.vendors.href}>Back to Vendors</Link>
        </Button>
      </Empty>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title={vendor.name}
        actions={
          <>
            <VendorStatusBadge status={vendor.status} />
            {vendor.type && (
              <Badge variant="outline">{getVendorTypeLabel(vendor.type)}</Badge>
            )}
            {canEdit && (
              <Button variant="outline" size="sm" asChild>
                <Link href={routes.thirdParty.vendors.detail(vendor.id).edit}>
                  <Edit className="mr-2 h-4 w-4" /> Edit
                </Link>
              </Button>
            )}
          </>
        }
      />

      <Tabs defaultValue="overview">
        <TabsList className="w-full">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="contacts">
            Contacts
            {contacts.length > 0 && (
              <span className="ml-1.5 rounded-full bg-zinc-200 px-1.5 py-0.5 text-xs dark:bg-zinc-700">
                {contacts.length}
              </span>
            )}
          </TabsTrigger>
          {canReadFinancials && (
            <TabsTrigger value="banking">
              Banking
              {bankAccounts.length > 0 && (
                <span className="ml-1.5 rounded-full bg-zinc-200 px-1.5 py-0.5 text-xs dark:bg-zinc-700">
                  {bankAccounts.length}
                </span>
              )}
            </TabsTrigger>
          )}
          {canReadFinancials && (
            <TabsTrigger value="tax">Tax & Legal</TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="overview" className="mt-4">
          <VendorOverviewTab vendorId={vendorId} vendor={vendor} />
        </TabsContent>

        <TabsContent value="contacts" className="mt-4">
          <VendorContactsTab vendorId={vendorId} />
        </TabsContent>

        {canReadFinancials && (
          <TabsContent value="banking" className="mt-4">
            <VendorBankingTab vendorId={vendorId} />
          </TabsContent>
        )}

        {canReadFinancials && (
          <TabsContent value="tax" className="mt-4">
            <VendorTaxTab vendorId={vendorId} />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}

export default function VendorDetailPage(
  props: Parameters<typeof VendorDetailPageContent>[0]
) {
  return (
    <AccessGate
      config={VENDOR_READ_ACCESS}
      subject="view vendors"
      allowed="roles your organization has given this permission"
      backHref={routes.thirdParty.href}
      backLabel="Back to Third Party"
    >
      <VendorDetailPageContent {...props} />
    </AccessGate>
  );
}
