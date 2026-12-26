'use client';

import { TypedInspectionView } from '@/features/inspections/components';
import { InspectionCategory, InspectionType } from '@/types/inspection';
import { AccessGate } from '@/components/common/access-gate';
import { INSPECTION_READ_ACCESS } from '@/nav/access/roles';
import { routes } from '@/nav';

function SafetyInspectionsPageContent() {
  return (
    <TypedInspectionView
      category={InspectionCategory.SAFETY}
      createType={InspectionType.SAFETY}
      title="Safety"
      description="Site safety inspections: PPE, access, plant and housekeeping"
    />
  );
}

export default function SafetyInspectionsPage() {
  return (
    <AccessGate
      config={INSPECTION_READ_ACCESS}
      subject="view inspections"
      allowed="roles your organization has given this permission"
      backHref={routes.href}
      backLabel="Back to Home"
    >
      <SafetyInspectionsPageContent />
    </AccessGate>
  );
}
