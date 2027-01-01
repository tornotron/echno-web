'use client';

import { StatTile } from '@/components/shared/stat-tiles';
import { PageHeader } from '@/components/common/page-header';
import { PageSkeleton } from '@/components/common/page-skeleton';
import { useState } from 'react';
import { OrganizationCard } from '@/features/organization';
import { SearchAndFilter } from '@/components/common';
import { Button } from '@/components/shadcn/button';
import { Plus, Search, Building2 } from 'lucide-react';
import Link from 'next/link';
import { routes } from '@/nav';
import { useOrganizationSummaries } from '@tornotron/echno-core/organization/hooks';

export default function OrganizationsPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'active' | 'inactive'
  >('all');

  // The cards render counts and a logo, which the summary now carries, so
  // the page no longer pulls every project and employee of every
  // organization to print two numbers.
  const { data: organizations, isLoading, error } = useOrganizationSummaries();

  if (isLoading) {
    return <PageSkeleton label="Loading organizations" />;
  }

  if (error) {
    return (
      <div className="flex h-screen items-center justify-center text-red-500">
        Error loading organizations
      </div>
    );
  }

  // Filter organizations based on search and status
  const filteredOrganizations = (organizations || []).filter((org) => {
    const matchesSearch =
      org.organizationName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      org.organizationAddress
        .toLowerCase()
        .includes(searchQuery.toLowerCase()) ||
      org.organizationEmail.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'active' && org.isActive) ||
      (statusFilter === 'inactive' && !org.isActive);

    return matchesSearch && matchesStatus;
  });

  const hasActiveFilters = !!searchQuery || statusFilter !== 'all';

  const clearFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <PageHeader
        title="Organizations"
        description="Manage and view all organizations"
        actions={
          <Button asChild>
            <Link href={routes.organizations.new}>
              <Plus className="mr-2 h-4 w-4" />
              Create Organization
            </Link>
          </Button>
        }
      />

      {/* Search and Filters */}
      <SearchAndFilter
        variant="card"
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search organizations..."
        hasActiveFilters={hasActiveFilters}
        onClearFilters={clearFilters}
        filters={[
          {
            placeholder: 'Status',
            options: [
              { value: 'all', label: 'All Status' },
              { value: 'active', label: 'Active' },
              { value: 'inactive', label: 'Inactive' },
            ],
            value: statusFilter,
            onChange: (value) =>
              setStatusFilter(value as 'all' | 'active' | 'inactive'),
          },
        ]}
      />
      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatTile
          label="Total Organizations"
          value={(organizations || []).length}
        />
        <StatTile
          label="Active"
          tone="green"
          value={(organizations || []).filter((org) => org.isActive).length}
        />
        <StatTile
          label="Inactive"
          value={(organizations || []).filter((org) => !org.isActive).length}
        />
      </div>
      {/* Organizations Grid */}
      {filteredOrganizations.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredOrganizations.map((organization) => (
            <OrganizationCard
              key={organization.id}
              organization={organization}
            />
          ))}
        </div>
      ) : (
        <div className="py-12 text-center">
          <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-full bg-zinc-100 dark:bg-zinc-800">
            {searchQuery || statusFilter !== 'all' ? (
              <Search className="h-8 w-8 text-zinc-400" />
            ) : (
              <Building2 className="h-8 w-8 text-zinc-400" />
            )}
          </div>
          <h3 className="mb-2 text-lg font-semibold text-zinc-900 dark:text-zinc-100">
            No organizations found
          </h3>
          <p className="text-muted-foreground mb-6">
            {searchQuery || statusFilter !== 'all'
              ? "Try adjusting your filters to find what you're looking for."
              : 'Get started by creating a new organization. To join an existing one, ask its administrator for an invitation.'}
          </p>
          {!searchQuery && statusFilter === 'all' && (
            <div className="flex justify-center gap-3">
              <Button asChild>
                <Link href={routes.organizations.new}>
                  <Plus className="mr-2 h-4 w-4" />
                  Create Organization
                </Link>
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
