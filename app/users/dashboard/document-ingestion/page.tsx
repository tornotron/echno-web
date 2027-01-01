'use client';

import Link from 'next/link';
import { Building2 } from 'lucide-react';
import { HelpNote, PageHeader } from '@/components/common';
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
        description="Upload tender files and turn what they say into checked values."
        help={
          <HelpNote subject="importing from documents">
            <p>
              Upload the tender files and confirm what each one is. Check each
              value read from them against its page or cell, then apply the
              values you accept.
            </p>
          </HelpNote>
        }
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
        <div className="space-y-4 sm:space-y-6">
          <IngestPackagesList />
          <IngestSettingsPanel />
        </div>
      </IngestionGate>
    </div>
  );
}
