'use client';

import { useOrganization } from '@/components/providers/organization-provider';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/shadcn/select';
import { Building } from 'lucide-react';
import { useAuthSession } from '@/lib/auth/client';

export function OrganizationSelector() {
  const { data: session } = useAuthSession();
  const { defaultOrganization, setDefaultOrganization, organizations } =
    useOrganization();

  if (!session || organizations.length === 0) return null;

  return (
    <Select
      value={defaultOrganization?.id?.toString() || ''}
      onValueChange={(value) => {
        const organization = organizations.find(
          (org) => String(org.id) === value
        );
        if (organization) setDefaultOrganization(organization);
      }}
    >
      <SelectTrigger
        aria-label="Organization"
        className="md:border-border md:bg-background size-10 justify-center border-transparent bg-transparent p-0 shadow-none md:w-36 md:justify-between md:px-3 xl:w-48 max-md:[&>span]:hidden! max-md:[&>svg:last-child]:hidden"
      >
        <Building
          className="text-muted-foreground size-4 shrink-0"
          aria-hidden="true"
        />
        <SelectValue placeholder="Organization" />
      </SelectTrigger>
      <SelectContent>
        {organizations.map((org) => (
          <SelectItem key={org.id} value={String(org.id)}>
            {org.organizationName}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
