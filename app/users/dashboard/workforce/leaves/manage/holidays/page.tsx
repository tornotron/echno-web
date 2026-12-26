/**
 * app/users/dashboard/workforce/leaves/manage/holidays/page.tsx
 *
 * The organisation's declared holidays by year and its working week, for
 * readers who may change them.
 */

'use client';

import { HolidaysManager } from '@/features/leave/components/holidays-manager';
import { AccessGate } from '@/components/common/access-gate';
import { PageHeader } from '@/components/common';
import { routes } from '@/nav';
import { HOLIDAY_MANAGE_ACCESS } from '@/nav/access/roles';

export default function HolidaysPage() {
  return (
    <AccessGate
      config={HOLIDAY_MANAGE_ACCESS}
      subject="manage the holiday calendar"
      allowed="roles your organization has given this permission"
      backHref={routes.workforce.leaves.manage.href}
      backLabel="Back to Dashboard"
    >
      <div className="space-y-6">
        <PageHeader
          title="Holiday Calendar"
          description="Declared holidays and the working week, read when leave is charged"
        />
        <HolidaysManager />
      </div>
    </AccessGate>
  );
}
