import { PageHeader } from '@/components/common/page-header';
import { Button } from '@/components/shadcn/button';
import { Plus } from 'lucide-react';
import Link from 'next/link';
import { routes } from '@/nav';

export function InvitationHeader() {
  return (
    <PageHeader
      className="mb-6"
      title="Employee Invitations"
      description="Manage and track employee invitation status"
      actions={
        <Button asChild>
          <Link href={routes.workforce.employees.invitations.new}>
            <Plus className="mr-2 h-4 w-4" />
            Create Invitation
          </Link>
        </Button>
      }
    />
  );
}
