import { PageHeader } from '@/components/common/page-header';
import { InvitationForm } from '@/features/invitation';
import { AccessGate } from '@/components/common/access-gate';
import { INVITATION_ACCESS } from '@/nav/access/roles';
import { routes } from '@/nav';

function NewInvitationPageContent() {
  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title="Invite a Person"
        description="Send an invitation link that joins the person to your organization"
      />
      <InvitationForm />
    </div>
  );
}

export default function NewInvitationPage() {
  return (
    <AccessGate
      config={INVITATION_ACCESS}
      subject="invite people"
      allowed="roles your organization has given this permission"
      backHref={routes.href}
      backLabel="Back to Home"
    >
      <NewInvitationPageContent />
    </AccessGate>
  );
}
