'use client';

import { useRouter } from 'next/navigation';
import { PageHeader } from '@/components/common/page-header';
import { ToolboxTalksForm } from '@/features/toolbox-talks';
import { routes } from '@/nav';
import { AccessGate } from '@/components/common/access-gate';
import { TOOLBOX_TALK_CREATE_ACCESS } from '@/nav/access/roles';

function NewToolboxTalkPageContent() {
  const router = useRouter();
  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title="New Toolbox Talk"
        description="Draft a talk, then record it once the crew has been marked."
      />
      <div className="max-w-3xl">
        <ToolboxTalksForm
          onSaved={(talk) =>
            router.push(routes.toolboxTalks.detail(talk.id).href)
          }
          onCancel={() => router.push(routes.toolboxTalks.href)}
        />
      </div>
    </div>
  );
}

export default function NewToolboxTalkPage() {
  return (
    <AccessGate
      config={TOOLBOX_TALK_CREATE_ACCESS}
      subject="create toolbox talks"
      allowed="roles your organization has given this permission"
      backHref={routes.toolboxTalks.href}
      backLabel="Back to Toolbox Talks"
    >
      <NewToolboxTalkPageContent />
    </AccessGate>
  );
}
