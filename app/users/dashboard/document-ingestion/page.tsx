'use client';

import Link from 'next/link';
import { Building2 } from 'lucide-react';
import { PageHeader } from '@/components/common/page-header';
import { Button } from '@/components/shadcn/button';
import {
  IngestionGate,
  IngestPackagesList,
  IngestSettingsPanel,
} from '@/features/document-ingestion';
import { routes } from '@/nav';

export default function DocumentIngestionPage() {
  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title="Import from documents"
        description="Upload tender files, confirm what each one is, check each value read from them against its page or cell, and apply the values you accept."
        actions={
          <Button asChild variant="outline">
            <Link href={routes.documentIngestion.companyProfile}>
              <Building2 className="size-4" />
              Company profile
            </Link>
          </Button>
        }
      />
      <IngestionGate>
        <div className="flex flex-col gap-6">
          <IngestPackagesList />
          <IngestSettingsPanel />
        </div>
      </IngestionGate>
    </div>
  );
}
