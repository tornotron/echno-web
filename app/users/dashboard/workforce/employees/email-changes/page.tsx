'use client';

import { AccessGate } from '@/components/common';
import { EMAIL_CHANGE_ACCESS, EmailChangeList } from '@/features/email-change';
import { routes } from '@/nav';

export default function EmailChangesPage() {
  return (
    <AccessGate
      config={EMAIL_CHANGE_ACCESS}
      subject="review email change requests"
      allowed="System Admins"
      backHref={routes.workforce.employees.href}
      backLabel="Back to Employees"
    >
      <EmailChangeList />
    </AccessGate>
  );
}
