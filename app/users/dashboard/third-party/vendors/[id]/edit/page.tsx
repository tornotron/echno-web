'use client';

import { use } from 'react';
import { Building2 } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/shadcn/button';
import { routes } from '@/nav';
import { useVendor } from '@tornotron/echno-core/vendor/hooks';
import { VendorEditor } from '@/features/vendor/components/vendor-editor';
import {
  Empty,
  EmptyErrorMedia,
  EmptyHeader,
  EmptyTitle,
  EmptyDescription,
} from '@/components/shadcn/empty';
import { AccessGate } from '@/components/common';
import { VENDOR_EDIT_ACCESS } from '@/nav/access/roles';
import { PageSkeleton } from '@/components/common/page-skeleton';

interface PageProps {
  params: Promise<{ id: string }>;
}

function VendorEditPageContent({ params }: PageProps) {
  const { id } = use(params);
  const vendorId = Number(id);

  const { data: vendor, isLoading } = useVendor(vendorId);

  if (isLoading) {
    return <PageSkeleton variant="form" />;
  }

  if (!vendor) {
    return (
      <Empty variant="default">
        <EmptyErrorMedia>
          <Building2 className="size-6" />
        </EmptyErrorMedia>
        <EmptyHeader>
          <EmptyTitle>Vendor not found</EmptyTitle>
          <EmptyDescription>
            This vendor may have been deleted or does not exist.
          </EmptyDescription>
        </EmptyHeader>
        <Button asChild>
          <Link href={routes.thirdParty.vendors.href}>Back to Vendors</Link>
        </Button>
      </Empty>
    );
  }

  return <VendorEditor vendor={vendor} vendorId={vendorId} />;
}

export default function VendorEditPage(
  props: Parameters<typeof VendorEditPageContent>[0]
) {
  return (
    <AccessGate
      config={VENDOR_EDIT_ACCESS}
      subject="edit vendors"
      allowed="roles your organization has given this permission"
      backHref={routes.href}
      backLabel="Back to Home"
    >
      <VendorEditPageContent {...props} />
    </AccessGate>
  );
}
