'use client';

import { useParams } from 'next/navigation';
import { AccessGate } from '@/components/common';
import { InspectionRuntime } from '@/features/inspections/components';
import { routes } from '@/nav';
import { INSPECTION_EDIT_ACCESS } from '@/nav/access/roles';

export default function RunInspectionPage() {
  const params = useParams();
  const inspectionId = params.id as string;

  return (
    <AccessGate
      config={INSPECTION_EDIT_ACCESS}
      subject="run inspections"
      allowed="people who can edit inspections"
      backHref={routes.inspections.href}
      backLabel="Back to Inspections"
    >
      <InspectionRuntime inspectionId={inspectionId} />
    </AccessGate>
  );
}
