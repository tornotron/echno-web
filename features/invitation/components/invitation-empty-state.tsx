import Link from 'next/link';
import { routes } from '@/nav';
import { Mail, Plus } from 'lucide-react';
import {
  Empty,
  EmptyMedia,
  EmptyHeader,
  EmptyTitle,
  EmptyDescription,
} from '@/components/shadcn/empty';
import { Button } from '@/components/shadcn/button';
import { BulkInvitationButton } from './bulk-invitation-button';

export function InvitationEmptyState() {
  return (
    <Empty variant="default">
      <EmptyMedia variant="icon">
        <Mail className="size-6" />
      </EmptyMedia>
      <EmptyHeader>
        <EmptyTitle>No Invitations Yet</EmptyTitle>
        <EmptyDescription>
          Invite the first person by email. They join when they accept the link.
        </EmptyDescription>
      </EmptyHeader>
      <div className="flex flex-wrap justify-center gap-2">
        <Button asChild>
          <Link href={routes.workforce.employees.invitations.new}>
            <Plus className="mr-2 h-4 w-4" />
            Invite Person
          </Link>
        </Button>
        <BulkInvitationButton />
      </div>
    </Empty>
  );
}
