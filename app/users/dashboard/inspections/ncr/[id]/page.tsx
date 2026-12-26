'use client';

import { use } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { PageHeader } from '@/components/common';
import { Button } from '@/components/shadcn/button';
import { useNcrById } from '@/hooks/inspection';
import { routes } from '@/nav';
import { NcrDetail } from '@/features/inspections/components/ncr-detail';
import { AccessGate } from '@/components/common/access-gate';
import { NCR_READ_ACCESS } from '@/nav/access/roles';

function NcrDetailPageContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: ncr } = useNcrById(id);

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title={ncr?.title ?? 'NCR'}
        description={ncr?.ncrNumber}
        actions={
          <Button asChild variant="outline">
            <Link href={routes.inspections.ncr.href}>
              <ArrowLeft className="size-4" />
              All NCRs
            </Link>
          </Button>
        }
      />

      <div className="max-w-3xl">
        <NcrDetail ncrId={id} />
      </div>
    </div>
  );
}

export default function NcrDetailPage(
  props: React.ComponentProps<typeof NcrDetailPageContent>
) {
  return (
    <AccessGate
      config={NCR_READ_ACCESS}
      subject="view NCRs"
      allowed="roles your organization has given this permission"
      backHref={routes.href}
      backLabel="Back to Home"
    >
      <NcrDetailPageContent {...props} />
    </AccessGate>
  );
}
