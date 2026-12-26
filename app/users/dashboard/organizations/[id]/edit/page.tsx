'use client';

import { use } from 'react';
import { notFound } from 'next/navigation';
import { useCurrentUserAccess } from '@tornotron/echno-core/access/hooks';
import { AccessGate } from '@/components/common/access-gate';
import { EditOrganizationForm } from '@/features/organization';
import { ORG_PROFILE_EDIT_ACCESS } from '@/nav/access/roles';
import { routes } from '@/nav';

interface EditOrganizationPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default function EditOrganizationPage({
  params,
}: EditOrganizationPageProps) {
  const resolvedParams = use(params);
  const id = Number.parseInt(resolvedParams.id);

  if (Number.isNaN(id)) {
    notFound();
  }

  return <GatedEditForm id={id} />;
}

/**
 * The backend checks the permission in the organization being edited. The
 * access read covers the current organization only, so another of the
 * reader's organizations is left to the backend.
 */
function GatedEditForm({ id }: { id: number }) {
  const { access, isLoading } = useCurrentUserAccess();
  const form = <EditOrganizationForm id={id} />;

  if (isLoading) return null;
  if (access && access.organizationId !== id) return form;

  return (
    <AccessGate
      config={ORG_PROFILE_EDIT_ACCESS}
      subject="edit this organization"
      allowed="roles your organization has given this permission"
      backHref={routes.organizations.href}
      backLabel="Back to Organizations"
    >
      {form}
    </AccessGate>
  );
}
