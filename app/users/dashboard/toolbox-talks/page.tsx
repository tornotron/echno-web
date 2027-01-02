'use client';

import Link from 'next/link';
import { Plus } from 'lucide-react';
import { Can } from '@/components/common/can';
import { PageHeader } from '@/components/common/page-header';
import { Button } from '@/components/shadcn/button';
import { ToolboxTalksList } from '@/features/toolbox-talks';
import { routes } from '@/nav';
import { TOOLBOX_TALK_CREATE_ACCESS } from '@/nav/access/roles';

export default function ToolboxTalksPage() {
  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title="Toolbox Talks"
        description="The daily safety briefings given on site, with who attended."
        actions={
          <Can config={TOOLBOX_TALK_CREATE_ACCESS}>
            <Button asChild>
              <Link href={routes.toolboxTalks.new}>
                <Plus className="size-4" />
                New talk
              </Link>
            </Button>
          </Can>
        }
      />
      <ToolboxTalksList />
    </div>
  );
}
