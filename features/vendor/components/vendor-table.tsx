'use client';

import { useCan } from '@/hooks/use-can';
import { VENDOR_CREATE_ACCESS } from '@/nav/access/roles';

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { routes } from '@/nav';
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
import { Building2, Loader2, Search } from 'lucide-react';
import {
  VENDOR_STATUS_LABELS,
  VENDOR_TYPE_LABELS,
  VendorStatus,
  VendorType,
} from '@tornotron/echno-core/vendor/types';
import type { Vendor } from '@tornotron/echno-core/vendor/types';
import { VendorRow } from './vendor-row';
import {
  Empty,
  EmptyErrorMedia,
  EmptyMedia,
  EmptyHeader,
  EmptyTitle,
  EmptyDescription,
} from '@/components/shadcn/empty';

const STATUS_OPTIONS = [
  { value: 'all', label: 'All Statuses' },
  ...Object.values(VendorStatus).map((s) => ({
    value: s,
    label: VENDOR_STATUS_LABELS[s],
  })),
];

const TYPE_OPTIONS = [
  { value: 'all', label: 'All Types' },
  ...Object.values(VendorType).map((t) => ({
    value: t,
    label: VENDOR_TYPE_LABELS[t],
  })),
];

interface VendorTableProps {
  vendors: Vendor[];
  isLoading: boolean;
  isError: boolean;
  error?: Error | null;
  pageNo: number;
  pageSize: number;
  onPageChange: (pageNo: number) => void;
  onRetry: () => void;
  searchValue: string;
  onSearchChange: (v: string) => void;
  statusFilter: string;
  onStatusFilterChange: (v: string) => void;
  typeFilter: string;
  onTypeFilterChange: (v: string) => void;
}

export function VendorTable({
  vendors,
  isLoading,
  isError,
  error,
  pageNo,
  pageSize,
  onPageChange,
  onRetry,
  searchValue,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  typeFilter,
  onTypeFilterChange,
}: VendorTableProps) {
  const router = useRouter();
  const { allowed: canWrite } = useCan(VENDOR_CREATE_ACCESS);
  const hasFilters =
    searchValue !== '' || statusFilter !== 'all' || typeFilter !== 'all';

  const toolbar = (
    <CardHeader className="flex flex-row flex-wrap items-center gap-3 border-b px-5 py-3">
      <div className="relative w-full max-w-xs">
        <Search className="absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-zinc-400" />
        <Input
          value={searchValue}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search by name or email..."
          aria-label="Search by name or email"
          className="h-8 pl-8 text-sm"
        />
      </div>
      <Select value={statusFilter} onValueChange={onStatusFilterChange}>
        <SelectTrigger className="h-8 w-36 text-xs">
          <SelectValue placeholder="Status" />
        </SelectTrigger>
        <SelectContent>
          {STATUS_OPTIONS.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={typeFilter} onValueChange={onTypeFilterChange}>
        <SelectTrigger className="h-8 w-36 text-xs">
          <SelectValue placeholder="Type" />
        </SelectTrigger>
        <SelectContent>
          {TYPE_OPTIONS.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </CardHeader>
  );

  if (isLoading) {
    return (
      <Card>
        {toolbar}
        <CardContent className="flex justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin text-zinc-400" />
        </CardContent>
      </Card>
    );
  }

  if (isError) {
    return (
      <Card>
        {toolbar}
        <CardContent>
          <Empty variant="default">
            <EmptyErrorMedia>
              <Building2 className="size-6" />
            </EmptyErrorMedia>
            <EmptyHeader>
              <EmptyTitle>Failed to load vendors</EmptyTitle>
              <EmptyDescription>
                {error instanceof Error
                  ? error.message
                  : 'An unexpected error occurred.'}
              </EmptyDescription>
            </EmptyHeader>
            <Button variant="outline" onClick={onRetry}>
              Retry
            </Button>
          </Empty>
        </CardContent>
      </Card>
    );
  }

  if (vendors.length === 0) {
    return (
      <Card>
        {toolbar}
        <CardContent>
          <Empty variant="default">
            <EmptyMedia variant="icon">
              <Building2 className="size-6" />
            </EmptyMedia>
            <EmptyHeader>
              <EmptyTitle>No vendors found</EmptyTitle>
              <EmptyDescription>
                {hasFilters
                  ? 'Try adjusting your filters.'
                  : 'Add your first vendor to get started.'}
              </EmptyDescription>
            </EmptyHeader>
            {!hasFilters && canWrite && (
              <Button asChild>
                <Link href={routes.thirdParty.vendors.new}>Add Vendor</Link>
              </Button>
            )}
          </Empty>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="gap-0 overflow-hidden py-0">
      {toolbar}
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Company & Contact</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Purchase Value</TableHead>
              <TableHead>Outstanding</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {vendors.map((vendor) => (
              <VendorRow
                key={vendor.id}
                vendor={vendor}
                onClick={() =>
                  router.push(routes.thirdParty.vendors.detail(vendor.id).href)
                }
              />
            ))}
          </TableBody>
        </Table>
      </CardContent>
      <div className="flex justify-end border-t px-5 py-3">
        <Pagination
          currentPage={pageNo + 1}
          totalPages={vendors.length < pageSize ? pageNo + 1 : pageNo + 2}
          onPageChange={(p) => onPageChange(p - 1)}
        />
      </div>
    </Card>
  );
}
