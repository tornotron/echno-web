'use client';

import { PageHeader } from '@/components/common/page-header';
import { VisionSettingsView } from '@/features/vision';

export default function VisionSettingsPage() {
  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title="Computer vision"
        description="How your organization's evidence images are checked by the detection models."
      />
      <VisionSettingsView />
    </div>
  );
}
