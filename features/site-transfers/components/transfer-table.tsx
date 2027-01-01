'use client';

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Pagination } from '@/components/common';
import { Button } from '@/components/shadcn/button';
import { Card, CardContent, CardHeader } from '@/components/shadcn/card';
import { Input } from '@/components/shadcn/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/shadcn/select';
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/shadcn/table';
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  EmptyDescription,
} from '@/components/shadcn/empty';
import { ArrowRightLeft, Search } from 'lucide-react';
import { routes } from '@/nav';
import {
  SiteTransferStatus,
  siteTransferStatusLabels,
  type SiteTransfer,
} from '@tornotron/echno-core/site-transfers/types';
import { TransferRow } from './transfer-row';
import { Can } from '@/components/common/can';
import { SITE_TRANSFER_CREATE_ACCESS } from '@/nav/access/roles';

const PAGE_SIZE_OPTIONS = [5, 10, 20, 50, 100];

interface TransferTableProps {
  paginated: SiteTransfer[];
  filteredCount: number;
  startIndex: number;
  itemsPerPage: number;
  onItemsPerPageChange: (n: number) => void;
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  hasActiveFilters: boolean;
  searchValue: string;
  onSearchChange: (v: string) => void;
  statusFilter: SiteTransferStatus | 'all';
  onStatusChange: (v: string) => void;
  projectFilter: string;
  onProjectChange: (v: string) => void;
  projectOptions: string[];
}

/**
 * Presentational site-transfer table: a search box, status and project filters,
 * the already-paginated rows, and pagination controls. It holds no data or
 * filter state of its own; the parent computes the filtered, paginated slice
 * and passes the current values plus their change handlers as props. Clicking a
 * row navigates to that transfer's detail page.
 */
export function TransferTable({
  paginated,
  filteredCount,
  startIndex,
  itemsPerPage,
  onItemsPerPageChange,
  currentPage,
  totalPages,
  onPageChange,
  hasActiveFilters,
  searchValue,
  onSearchChange,
  statusFilter,
  onStatusChange,
  projectFilter,
  onProjectChange,
  projectOptions,
}: TransferTableProps) {
  const router = useRouter();
  const endIndex = Math.min(startIndex + itemsPerPage, filteredCount);

  return (
    <Card className="gap-0 overflow-hidden py-0">
      <CardHeader className="flex flex-row flex-wrap items-center gap-3 border-b py-3">
        <div className="relative w-full max-w-xs">
          <Search className="absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-zinc-400" />
          <Input
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by transfer number, project or person…"
            aria-label="Search by transfer number, project or person"
            className="h-8 pl-8 text-sm"
          />
        </div>
        <Select value={statusFilter} onValueChange={onStatusChange}>
          <SelectTrigger className="h-8 w-36 text-xs">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            {Object.values(SiteTransferStatus).map((s) => (
              <SelectItem key={s} value={s}>
                {siteTransferStatusLabels[s]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={projectFilter} onValueChange={onProjectChange}>
          <SelectTrigger className="h-8 w-36 text-xs">
            <SelectValue placeholder="Project" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Projects</SelectItem>
            {projectOptions.map((p) => (
              <SelectItem key={p} value={p}>
                {p}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="ml-auto flex items-center gap-2 border-l pl-3">
          <span className="text-xs whitespace-nowrap text-zinc-500">
            Rows per page
          </span>
          <Select
            value={String(itemsPerPage)}
            onValueChange={(v) => onItemsPerPageChange(Number(v))}
          >
            <SelectTrigger className="h-8 w-16 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PAGE_SIZE_OPTIONS.map((n) => (
                <SelectItem key={n} value={String(n)}>
                  {n}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CardHeader>

      {paginated.length > 0 ? (
        <>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-6">Transfer #</TableHead>
                  <TableHead>Issue Date</TableHead>
                  <TableHead>Sending Person</TableHead>
                  <TableHead>From Project</TableHead>
                  <TableHead>To Project</TableHead>
                  <TableHead>Items</TableHead>
                  <TableHead className="pr-6">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginated.map((t) => (
                  <TransferRow
                    key={t.id}
                    transfer={t}
                    onClick={() =>
                      router.push(routes.resources.transfers.detail(t.id).href)
                    }
                  />
                ))}
              </TableBody>
            </Table>
          </CardContent>
          <div className="flex items-center justify-between border-t px-5 py-3">
            <span className="text-sm text-zinc-500">
              {startIndex + 1}–{endIndex} of {filteredCount} transfer
              {filteredCount === 1 ? '' : 's'}
            </span>
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={onPageChange}
            />
          </div>
        </>
      ) : (
        <CardContent className="py-5">
          <Empty variant="default">
            <EmptyMedia variant="icon">
              <ArrowRightLeft className="size-6" />
            </EmptyMedia>
            <EmptyHeader>
              <EmptyTitle>No transfers found</EmptyTitle>
              <EmptyDescription>
                {hasActiveFilters
                  ? 'No transfers match your search. Try adjusting your filters.'
                  : 'Create your first site transfer to get started.'}
              </EmptyDescription>
            </EmptyHeader>
            {!hasActiveFilters && (
              <Can config={SITE_TRANSFER_CREATE_ACCESS}>
                <Button asChild>
                  <Link href={routes.resources.transfers.new}>
                    New Transfer
                  </Link>
                </Button>
              </Can>
            )}
          </Empty>
        </CardContent>
      )}
    </Card>
  );
}
