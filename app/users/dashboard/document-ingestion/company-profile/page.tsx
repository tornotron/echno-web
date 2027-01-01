'use client';

import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { HelpNote, PageHeader } from '@/components/common';
import { Button } from '@/components/shadcn/button';
import {
  CompanyProfileEditor,
  IngestionGate,
} from '@/features/document-ingestion';
import { routes } from '@/nav';

export default function CompanyProfilePage() {
  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title="Company profile"
        description="What your company can show when a tender asks for qualifications."
        help={
          <HelpNote subject="the company profile">
            <p>
              The Tender Compliance Matrix compares a tender&apos;s requirements
              against this profile: turnover, similar projects, years in
              business, equipment and personnel, with the files that prove them.
            </p>
          </HelpNote>
        }
        actions={
          <Button asChild variant="outline">
            <Link href={routes.documentIngestion.href}>
              <ArrowLeft className="size-4" />
              All packages
            </Link>
          </Button>
        }
      />
      <IngestionGate>
        <CompanyProfileEditor />
      </IngestionGate>
    </div>
  );
}
