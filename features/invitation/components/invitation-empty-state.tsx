import Link from 'next/link';
import { routes } from '@/nav';
import { Mail, Plus } from 'lucide-react';
import { EmptyState } from '@/components/common';
import { Card } from '@/components/shadcn/card';
import { Button } from '@/components/shadcn/button';
import { BulkInvitationButton } from './bulk-invitation-button';

export function InvitationEmptyState() {
  return (
    <Card className="py-0">
      <EmptyState
        icon={Mail}
        title="No invitations yet"
        description="Invite the first person by email. They join when they accept the link."
        action={
          <div className="flex flex-wrap justify-center gap-2">
            <Button asChild>
              <Link href={routes.workforce.employees.invitations.new}>
                <Plus className="h-4 w-4" />
                Invite Person
              </Link>
            </Button>
            <BulkInvitationButton />
          </div>
        }
      />
    </Card>
  );
}
