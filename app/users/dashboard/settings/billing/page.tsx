'use client';

import { PageHeader } from '@/components/common/page-header';
import { Suspense } from 'react';
import { BillingSettingsView } from '@/features/billing';

export default function BillingSettingsPage() {
  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title="Billing"
        description="Your organization's plan, payment method and invoices."
      />
      <Suspense fallback={null}>
        <BillingSettingsView />
      </Suspense>
    </div>
  );
}
