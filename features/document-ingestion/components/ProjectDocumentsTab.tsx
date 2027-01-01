'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { FileInput, Loader2 } from 'lucide-react';
import { getErrorMessage } from '@tornotron/echno-core';
import {
  useCreateIngestPackage,
  useIngestPackages,
} from '@tornotron/echno-core/document-ingestion/hooks';
import { INGEST_TARGET } from '@tornotron/echno-core/document-ingestion/types';
import { Button } from '@/components/shadcn/button';
import { routes } from '@/nav';
import { projectTargetFieldLabel } from '../lib/labels';
import { IngestionGate } from './IngestionGate';
import { ProvenanceList } from './ProvenanceList';
import { ProjectItp } from './QualityReview';
import {
  EmptyState,
  ErrorState,
  ListSkeleton,
  Pagination,
} from '@/components/common';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/shadcn/card';

const PAGE_SIZE = 20;

/**
 * The project's Documents tab: its document packages, an "Import from
 * documents" action that starts a package for the project, which of the
 * project's fields came from a document, each with its source, and the
 * project's ITP as read from its specifications.
 */
export function ProjectDocumentsTab({
  projectId,
  projectName,
}: {
  projectId: number;
  projectName?: string;
}) {
  return (
    <IngestionGate>
      <ProjectDocuments projectId={projectId} projectName={projectName} />
    </IngestionGate>
  );
}

function ProjectDocuments({
  projectId,
  projectName,
}: {
  projectId: number;
  projectName?: string;
}) {
  const router = useRouter();
  const [page, setPage] = useState(0);
  const packages = useIngestPackages({ projectId, page, size: PAGE_SIZE });
  const create = useCreateIngestPackage();
  const own = packages.data?.content ?? [];
  const totalPages = packages.data?.totalPages ?? 0;

  const start = () => {
    create
      .mutateAsync({
        name: `${projectName ?? `Project ${projectId}`} documents`,
        projectId,
      })
      .then((pkg) => {
        if (pkg) router.push(routes.documentIngestion.detail(pkg.id).href);
      })
      .catch(() => {});
  };

  return (
    <div className="space-y-4 sm:space-y-6" data-testid="project-documents">
      <Card className="gap-0 overflow-hidden py-0">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 border-b py-3">
          <div className="space-y-1">
            <CardTitle className="text-base">Document packages</CardTitle>
            <CardDescription>
              Each package holds the tender files uploaded together.
            </CardDescription>
          </div>
          <Button type="button" disabled={create.isPending} onClick={start}>
            {create.isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <FileInput className="size-4" />
            )}
            Import from documents
          </Button>
        </CardHeader>
        {create.isError && (
          <p role="alert" className="text-destructive px-5 pt-4 text-sm">
            {getErrorMessage(create.error)}
          </p>
        )}
        {packages.isLoading ? (
          <ListSkeleton rows={3} label="Loading packages" />
        ) : packages.isError ? (
          <ErrorState
            title="Packages could not be loaded"
            description={getErrorMessage(packages.error)}
            onRetry={() => void packages.refetch()}
          />
        ) : own.length === 0 ? (
          <EmptyState
            icon={FileInput}
            title="No document package for this project yet"
            description="Import from documents starts a package, where you upload the tender files and check what was read from them."
          />
        ) : (
          <ul className="divide-y text-sm">
            {own.map((pkg) => (
              <li
                key={pkg.id}
                className="flex flex-wrap items-center justify-between gap-2 px-5 py-3"
              >
                <Link
                  href={routes.documentIngestion.detail(pkg.id).href}
                  className="text-primary font-medium hover:underline"
                >
                  {pkg.name}
                </Link>
                <span className="text-muted-foreground">
                  {pkg.documentCount === 1
                    ? '1 file'
                    : `${pkg.documentCount} files`}
                  {pkg.stage === 'AWARDED' ? ', awarded' : ', tender'}
                </span>
              </li>
            ))}
          </ul>
        )}
        {totalPages > 1 && (
          <div className="border-t px-5 py-3">
            <Pagination
              currentPage={page + 1}
              totalPages={totalPages}
              onPageChange={(next) => setPage(next - 1)}
            />
          </div>
        )}
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Fields read from documents
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ProvenanceList
            targetType={INGEST_TARGET.PROJECT}
            targetId={String(projectId)}
            fieldLabel={projectTargetFieldLabel}
            emptyText="No field of this project came from a document."
          />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Inspection and test plan</CardTitle>
        </CardHeader>
        <CardContent>
          <ProjectItp projectId={projectId} />
        </CardContent>
      </Card>
    </div>
  );
}
