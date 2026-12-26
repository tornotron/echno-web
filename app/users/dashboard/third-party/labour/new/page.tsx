'use client';

import { LabourEditForm } from '@/features/labour';
import { AccessGate } from '@/components/common';
import { LABOUR_CREATE_ACCESS } from '@/nav/access/roles';
import { routes } from '@/nav';

function NewLabourPageContent() {
  return <LabourEditForm isEdit={false} />;
}

export default function NewLabourPage() {
  return (
    <AccessGate
      config={LABOUR_CREATE_ACCESS}
      subject="add labour records"
      allowed="roles your organization has given this permission"
      backHref={routes.thirdParty.href}
      backLabel="Back to Third Party"
    >
      <NewLabourPageContent />
    </AccessGate>
  );
}
