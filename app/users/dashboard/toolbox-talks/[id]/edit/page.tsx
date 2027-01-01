'use client';

import { use } from 'react';
import { useRouter } from 'next/navigation';
import { useToolboxTalk } from '@tornotron/echno-core/toolbox-talks/hooks';
import { PageHeader } from '@/components/common/page-header';
import { ToolboxTalkEditPanel } from '@/features/toolbox-talks';
import { routes } from '@/nav';
import { AccessGate } from '@/components/common/access-gate';
import { TOOLBOX_TALK_EDIT_ACCESS } from '@/nav/access/roles';

function EditToolboxTalkPageContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const { data: talk, isPending, isError, error } = useToolboxTalk(id);
  const detail = routes.toolboxTalks.detail(id).href;

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader title="Edit Toolbox Talk" />
      <div className="max-w-3xl">
        <ToolboxTalkEditPanel
          talk={talk}
          isPending={isPending}
          isError={isError}
          error={error}
          onSaved={() => router.push(detail)}
          onCancel={() => router.push(detail)}
        />
      </div>
    </div>
  );
}

export default function EditToolboxTalkPage(
  props: React.ComponentProps<typeof EditToolboxTalkPageContent>
) {
  return (
    <AccessGate
      config={TOOLBOX_TALK_EDIT_ACCESS}
      subject="edit toolbox talks"
      allowed="roles your organization has given this permission"
      backHref={routes.toolboxTalks.href}
      backLabel="Back to Toolbox Talks"
    >
      <EditToolboxTalkPageContent {...props} />
    </AccessGate>
  );
}
