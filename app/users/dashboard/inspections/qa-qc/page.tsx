'use client';

import { TypedInspectionView } from '@/features/inspections/components';
import { InspectionCategory, InspectionType } from '@/types/inspection';
import { AccessGate } from '@/components/common/access-gate';
import { INSPECTION_READ_ACCESS } from '@/nav/access/roles';
import { routes } from '@/nav';

function QaQcInspectionsPageContent() {
  return (
    <TypedInspectionView
      category={InspectionCategory.QA_QC}
      createType={InspectionType.QUALITY}
      showTradeFilter
      title="QA/QC"
      description="Quality assurance and control inspections across your projects"
    />
  );
}

export default function QaQcInspectionsPage() {
  return (
    <AccessGate
      config={INSPECTION_READ_ACCESS}
      subject="view inspections"
      allowed="roles your organization has given this permission"
      backHref={routes.href}
      backLabel="Back to Home"
    >
      <QaQcInspectionsPageContent />
    </AccessGate>
  );
}
