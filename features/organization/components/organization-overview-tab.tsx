import { Mail, Phone, Globe, Users, Briefcase } from 'lucide-react';
import { PhoneDisplay } from '@/components/shadcn/phone-input';
import {
  DetailField,
  DetailFieldGrid,
  DetailSummary,
} from '@/components/shared/detail-summary';
import { StatTile, StatTileGrid } from '@/components/shared/stat-tiles';
import { routes } from '@/nav';
import type { Organization } from '@tornotron/echno-core/organization/types';
import { useCan } from '@/hooks/use-can';
import { EMPLOYEE_LIST_ACCESS } from '@/nav/access/roles';

interface OrganizationOverviewTabProps {
  organization: Organization;
  orgEmployeesCount: number;
  orgProjectsCount: number;
}

export function OrganizationOverviewTab({
  organization,
  orgEmployeesCount,
  orgProjectsCount,
}: OrganizationOverviewTabProps) {
  const { allowed: canList } = useCan(EMPLOYEE_LIST_ACCESS);
  return (
    <div className="space-y-4 sm:space-y-6">
      <DetailSummary
        title="Contact information"
        data-testid="organization-details"
        facts={[
          { label: 'Email', value: organization.organizationEmail },
          { label: 'Website', value: organization.organizationWebsite },
        ]}
      >
        <DetailFieldGrid>
          <DetailField label="Email" icon={Mail}>
            {organization.organizationEmail}
          </DetailField>
          <DetailField label="Phone" icon={Phone}>
            <PhoneDisplay value={organization.organizationPhone} asLink />
          </DetailField>
          {organization.organizationWebsite && (
            <DetailField label="Website" icon={Globe}>
              <a
                href={organization.organizationWebsite}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:underline dark:text-blue-400"
              >
                {organization.organizationWebsite}
              </a>
            </DetailField>
          )}
        </DetailFieldGrid>
      </DetailSummary>

      <StatTileGrid className="xl:grid-cols-4">
        <StatTile
          label="Employees"
          icon={Users}
          value={orgEmployeesCount}
          href={
            organization.id == null || !canList
              ? undefined
              : `${routes.workforce.employees.href}?organizationId=${organization.id}`
          }
        />
        <StatTile
          label="Projects"
          icon={Briefcase}
          value={orgProjectsCount}
          href={
            organization.id == null
              ? undefined
              : `${routes.projects.href}?organizationId=${organization.id}`
          }
        />
      </StatTileGrid>
    </div>
  );
}
