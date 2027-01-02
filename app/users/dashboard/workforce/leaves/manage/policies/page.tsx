/**
 * app/users/dashboard/workforce/leaves/manage/policies/page.tsx
 *
 * Admin-only leave policy management page.
 * Reuses LeavePoliciesManager component with additional statistics.
 */

'use client';

import { StatTile, StatTileGrid } from '@/components/shared/stat-tiles';
import { useRouter } from 'next/navigation';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/shadcn/card';
import { Button } from '@/components/shadcn/button';
import { Badge } from '@/components/shadcn/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/shadcn/alert';
import {
  Settings,
  ArrowLeft,
  CheckCircle,
  XCircle,
  Calendar,
  Users,
  AlertCircle,
} from 'lucide-react';
import { LeavePoliciesManager } from '@/features/leave/components/leave-policies-manager';
import { EarnedLeaveSettingsCard } from '@/features/leave/components/earned-leave/earned-leave-settings-card';
import { TableSkeleton } from '@/features/leave/components/skeletons';
import { useCan } from '@/hooks/use-can';
import { LEAVE_POLICIES_READ_ACCESS } from '@/nav/access/roles';
import { useAllLeavePolicies } from '@tornotron/echno-core/leave/hooks';
import { useUser } from '@tornotron/echno-core/user/hooks';
import { PageHeader } from '@/components/common';
import { routes } from '@/nav';

export default function LeavePoliciesPage() {
  const router = useRouter();
  const { allowed: canManagePolicies, isLoading: roleLoading } = useCan(
    LEAVE_POLICIES_READ_ACCESS
  );
  const { data: user } = useUser();
  const { data: policies } = useAllLeavePolicies();

  // Calculate statistics
  const totalPolicies = policies?.length || 0;
  const activePolicies = policies?.filter((p) => p.isActive).length || 0;
  const inactivePolicies = totalPolicies - activePolicies;

  // Check admin access
  if (roleLoading) {
    return (
      <div className="space-y-4 sm:space-y-6">
        <TableSkeleton statCount={3} />
      </div>
    );
  }

  if (!canManagePolicies) {
    return (
      <div className="space-y-4 sm:space-y-6">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Access Denied</AlertTitle>
          <AlertDescription>
            You don&apos;t have permission to access policy management. This
            feature is restricted to system and HR administrators.
          </AlertDescription>
        </Alert>
        <Button
          variant="outline"
          className="mt-4"
          onClick={() => router.push(routes.workforce.leaves.manage.href)}
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Dashboard
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <PageHeader
        title="Leave Policy Management"
        description="Configure and manage organization leave policies"
        badge={
          <Badge variant="secondary" className="text-sm">
            Admin Only
          </Badge>
        }
      />

      {/* Statistics */}
      <StatTileGrid>
        <StatTile
          label="Total Policies"
          value={totalPolicies}
          icon={Settings}
          tone="blue"
          hint="configured for organisation"
        />
        <StatTile
          label="Active Policies"
          value={activePolicies}
          icon={CheckCircle}
          tone="green"
          hint="currently in use"
        />
        <StatTile
          label="Inactive Policies"
          value={inactivePolicies}
          icon={XCircle}
          hint="disabled or archived"
        />
      </StatTileGrid>

      {/* Info Alert */}
      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Policy Management Guidelines</AlertTitle>
        <AlertDescription>
          <ul className="mt-2 list-inside list-disc space-y-1">
            <li>
              Ensure policies comply with labor laws and company regulations
            </li>
            <li>Active policies are immediately available to employees</li>
            <li>
              Changes to active policies affect all employees assigned to them
            </li>
            <li>
              Deactivating a policy does not affect existing leave balances
            </li>
          </ul>
        </AlertDescription>
      </Alert>

      {/* Main Policy Manager Component */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-semibold">
            Policy Configuration
          </CardTitle>
          <CardDescription className="text-xs">
            Create, Edit, and Manage leave policies for your organization
          </CardDescription>
        </CardHeader>
        <CardContent>
          {user?.defaultOrganizationId ? (
            <LeavePoliciesManager organizationId={user.defaultOrganizationId} />
          ) : (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Organization Not Found</AlertTitle>
              <AlertDescription>
                Unable to load organization information. Please ensure
                you&apos;re logged in and have an active organization.
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      <EarnedLeaveSettingsCard />

      {/* Usage Statistics (Placeholder) */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm font-semibold">
            <Users className="h-5 w-5" />
            Policy Usage Statistics
          </CardTitle>
          <CardDescription className="text-xs">
            Employee enrollment and usage patterns
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <Calendar className="text-muted-foreground mb-4 h-12 w-12" />
            <p className="text-muted-foreground mb-2">
              Usage analytics coming soon
            </p>
            <p className="text-muted-foreground text-sm">
              Track which policies are most utilized and monitor compliance
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
