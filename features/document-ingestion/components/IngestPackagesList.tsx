'use client';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/shadcn/select';
import { formatDateForInput, parseUTCDate } from '@/lib/utils/date-utils';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FileInput, Loader2, Plus } from 'lucide-react';
import { getErrorMessage } from '@tornotron/echno-core';
import {
  useCreateIngestPackage,
  useIngestPackages,
} from '@tornotron/echno-core/document-ingestion/hooks';
import { useProjects } from '@tornotron/echno-core/project/hooks';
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/shadcn/table';
import { routes } from '@/nav';
import {
  EmptyState,
  ErrorState,
  ListSkeleton,
  Pagination,
} from '@/components/common';

const PAGE_SIZE = 20;

/** The packages of the organization, newest first, with a form to start one. */
export function IngestPackagesList() {
  const [page, setPage] = useState(0);
  const { data, isLoading, isError, error, refetch } = useIngestPackages({
    page,
    size: PAGE_SIZE,
  });
  const { data: projects = [] } = useProjects();
  const projectName = useMemo(() => {
    const byId = new Map(projects.map((p) => [p.id, p.projectName]));
    return (id: number | undefined) =>
      id === undefined ? 'No project' : (byId.get(id) ?? `#${id}`);
  }, [projects]);

  return (
    <div className="space-y-4 sm:space-y-6" data-testid="ingest-packages">
      <NewPackageForm />
      <Card className="gap-0 overflow-hidden py-0">
        <CardHeader className="border-b py-3">
          <CardTitle className="text-base">Packages</CardTitle>
        </CardHeader>
        {isLoading ? (
          <ListSkeleton label="Loading packages" />
        ) : isError ? (
          <ErrorState
            title="Packages could not be loaded"
            description={getErrorMessage(error)}
            onRetry={() => void refetch()}
          />
        ) : !data || data.content.length === 0 ? (
          <EmptyState
            icon={FileInput}
            title="No packages yet"
            description="A package holds the files of one tender. Name one above, then upload its files."
          />
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Package</TableHead>
                  <TableHead>Project</TableHead>
                  <TableHead className="text-right">Files</TableHead>
                  <TableHead>Created</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.content.map((pkg) => (
                  <TableRow key={pkg.id}>
                    <TableCell>
                      <Link
                        href={routes.documentIngestion.detail(pkg.id).href}
                        className="font-medium hover:underline"
                      >
                        {pkg.name}
                      </Link>
                    </TableCell>
                    <TableCell>{projectName(pkg.projectId)}</TableCell>
                    <TableCell className="text-right">
                      {pkg.documentCount}
                    </TableCell>
                    <TableCell>
                      {formatDateForInput(
                        parseUTCDate(pkg.createdAt) ?? undefined
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {data.totalPages > 1 && (
              <div className="border-t px-5 py-3">
                <Pagination
                  currentPage={data.page + 1}
                  totalPages={data.totalPages}
                  onPageChange={(next) => setPage(next - 1)}
                />
              </div>
            )}
          </>
        )}
      </Card>
    </div>
  );
}

function NewPackageForm() {
  const router = useRouter();
  const create = useCreateIngestPackage();
  const { data: projects = [] } = useProjects();
  const [name, setName] = useState('');
  const [projectId, setProjectId] = useState('');

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    const pkg = await create.mutateAsync({
      name: trimmed,
      projectId: projectId ? Number(projectId) : undefined,
    });
    setName('');
    setProjectId('');
    if (pkg) router.push(routes.documentIngestion.detail(pkg.id).href);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">New package</CardTitle>
      </CardHeader>
      <CardContent>
        <form
          className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end"
          onSubmit={(event) => {
            submit(event).catch(() => {});
          }}
        >
          <div className="flex min-w-0 flex-col gap-1.5 sm:max-w-xl sm:flex-1">
            <Label htmlFor="package-name">Name</Label>
            <Input
              id="package-name"
              value={name}
              placeholder="Tower C civil works tender"
              onChange={(event) => setName(event.target.value)}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="package-project">Project (optional)</Label>
            <Select
              value={projectId}
              onValueChange={(next) => setProjectId(next)}
            >
              <SelectTrigger id="package-project" className="w-full">
                <SelectValue placeholder="No project yet" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">No project yet</SelectItem>
                {projects.map((project) => (
                  <SelectItem key={project.id} value={String(project.id)}>
                    {project.projectName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button type="submit" disabled={!name.trim() || create.isPending}>
            {create.isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Plus className="size-4" />
            )}
            Start package
          </Button>
        </form>
        {create.isError && (
          <p role="alert" className="text-destructive mt-2 text-sm">
            {getErrorMessage(create.error)}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
