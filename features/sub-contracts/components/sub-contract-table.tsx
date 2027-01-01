'use client';

import { useRowSelection } from '@/hooks/use-row-selection';
import { useCan } from '@/hooks/use-can';
import { SUB_CONTRACT_CREATE_ACCESS } from '@/nav/access/roles';

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Pagination } from '@/components/common';
import { Button } from '@/components/shadcn/button';
import { Card, CardContent } from '@/components/shadcn/card';
import { Checkbox } from '@/components/shadcn/checkbox';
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
  TableSelectionBar,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
  ListToolbar,
  ListFooter,
} from '@/components/shadcn/table';
import {
  Empty,
  EmptyErrorMedia,
  EmptyMedia,
  EmptyHeader,
  EmptyTitle,
  EmptyDescription,
} from '@/components/shadcn/empty';
import { FileText, Loader2, Search } from 'lucide-react';
import { routes } from '@/nav';
import type { SubContract } from '@/types/third-party/sub-contract';
import { SubContractRow } from './sub-contract-row';

const PAGE_SIZE_OPTIONS = [5, 10, 20, 50, 100];

interface SubContractTableProps {
  paginated: SubContract[];
  filteredCount: number;
  startIndex: number;
  itemsPerPage: number;
  onItemsPerPageChange: (n: number) => void;
  currentPage: number;
  totalPages: number;
  onPageChange: (p: number) => void;
  hasActiveFilters: boolean;
  isLoading: boolean;
  isError: boolean;
  searchValue: string;
  onSearchChange: (v: string) => void;
  statusFilter: string;
  onStatusChange: (v: string) => void;
  typeFilter: string;
  onTypeChange: (v: string) => void;
  projectFilter: string;
  onProjectChange: (v: string) => void;
  projectOptions: string[];
}

export function SubContractTable({
  paginated,
  filteredCount,
  startIndex,
  itemsPerPage,
  onItemsPerPageChange,
  currentPage,
  totalPages,
  onPageChange,
  hasActiveFilters,
  isLoading,
  isError,
  searchValue,
  onSearchChange,
  statusFilter,
  onStatusChange,
  typeFilter,
  onTypeChange,
  projectFilter,
  onProjectChange,
  projectOptions,
}: SubContractTableProps) {
  const router = useRouter();
  const { allowed: canWrite } = useCan(SUB_CONTRACT_CREATE_ACCESS);

  const endIndex = Math.min(startIndex + itemsPerPage, filteredCount);
  const selection = useRowSelection(
    paginated.map((row) => row.id),
    JSON.stringify([
      currentPage,
      itemsPerPage,
      searchValue,
      projectFilter,
      statusFilter,
    ])
  );

  return (
    <Card className="gap-0 overflow-hidden py-0">
      <ListToolbar>
        <div className="relative w-full max-w-xs">
          <Search className="absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-zinc-400" />
          <Input
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by contract, ID, or contractor..."
            aria-label="Search by contract, ID, or contractor"
            className="h-8 pl-8 text-sm"
          />
        </div>
        <Select value={statusFilter} onValueChange={onStatusChange}>
          <SelectTrigger size="sm" className="w-36">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="draft">Draft</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="onHold">On Hold</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="terminated">Terminated</SelectItem>
            <SelectItem value="expired">Expired</SelectItem>
          </SelectContent>
        </Select>
        <Select value={typeFilter} onValueChange={onTypeChange}>
          <SelectTrigger size="sm" className="w-36">
            <SelectValue placeholder="Type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            <SelectItem value="lumpsum">Lump Sum</SelectItem>
            <SelectItem value="itemRate">Item Rate</SelectItem>
            <SelectItem value="timeAndMaterial">Time & Material</SelectItem>
            <SelectItem value="costPlus">Cost Plus</SelectItem>
            <SelectItem value="unitPrice">Unit Price</SelectItem>
          </SelectContent>
        </Select>
        <Select value={projectFilter} onValueChange={onProjectChange}>
          <SelectTrigger size="sm" className="w-36">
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
            <SelectTrigger size="sm" className="w-20">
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
      </ListToolbar>

      <CardContent className="p-0">
        {(() => {
          if (isLoading)
            return (
              <div className="flex justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-zinc-400" />
              </div>
            );
          if (isError)
            return (
              <CardContent>
                <Empty variant="default">
                  <EmptyErrorMedia>
                    <FileText className="size-6" />
                  </EmptyErrorMedia>
                  <EmptyHeader>
                    <EmptyTitle>Failed to load sub-contracts</EmptyTitle>
                    <EmptyDescription>
                      An unexpected error occurred. Please try again.
                    </EmptyDescription>
                  </EmptyHeader>
                </Empty>
              </CardContent>
            );
          if (paginated.length > 0)
            return (
              <Table>
                <TableSelectionBar
                  count={selection.selected.length}
                  onClear={selection.clear}
                />
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">
                      <Checkbox
                        {...selection.headerProps}

                        aria-label="Select all"
                      />
                    </TableHead>
                    <TableHead>Contract Details</TableHead>
                    <TableHead>Contractor</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Progress</TableHead>
                    <TableHead>Value</TableHead>
                    <TableHead>Outstanding</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginated.map((contract) => (
                    <SubContractRow
                      key={contract.id}
                      contract={contract}
                      onClick={() =>
                        router.push(
                          routes.thirdParty.subContracts.detail(contract.id)
                            .href
                        )
                      }
                      selectionProps={selection.rowProps(contract.id)}
                    />
                  ))}
                </TableBody>
              </Table>
            );
          return (
            <CardContent>
              <Empty variant="default">
                <EmptyMedia variant="icon">
                  <FileText className="size-6" />
                </EmptyMedia>
                <EmptyHeader>
                  <EmptyTitle>No contracts found</EmptyTitle>
                  <EmptyDescription>
                    {hasActiveFilters
                      ? 'Try adjusting your search or filters.'
                      : 'Add your first sub-contract to get started.'}
                  </EmptyDescription>
                </EmptyHeader>
                {!hasActiveFilters && canWrite && (
                  <Button asChild>
                    <Link href={routes.thirdParty.subContracts.new}>
                      New Contract
                    </Link>
                  </Button>
                )}
              </Empty>
            </CardContent>
          );
        })()}
      </CardContent>

      <ListFooter>
        <span className="text-sm text-zinc-500">
          {filteredCount === 0
            ? '0 records'
            : `${startIndex + 1}–${endIndex} of ${filteredCount} record${filteredCount === 1 ? '' : 's'}`}
        </span>
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={onPageChange}
        />
      </ListFooter>
    </Card>
  );
}
