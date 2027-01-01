'use client';

import { PageHeader } from '@/components/common/page-header';
import { ToolboxTalksList } from '@/features/toolbox-talks';

export default function ToolboxTalksPage() {
  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title="Toolbox Talks"
        description="The daily safety briefings given on site, with who attended."
      />
      <ToolboxTalksList />
    </div>
  );
}
