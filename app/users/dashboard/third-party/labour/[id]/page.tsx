'use client';
import { use, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/shadcn/button';
import { Badge } from '@/components/shadcn/badge';
import { PhoneDisplay } from '@/components/shadcn/phone-input';
import {
  Edit,
  Loader2,
  Trash2,
  Phone,
  Mail,
  MapPin,
  Calendar,
  DollarSign,
  User,
  HardHat,
} from 'lucide-react';
import { PageHeader, AccessGate } from '@/components/common';
import {
  DetailField,
  DetailFieldGrid,
  DetailSummary,
} from '@/components/shared/detail-summary';
import { StatTile, StatTileGrid } from '@/components/shared/stat-tiles';
import { format } from 'date-fns';
import Link from 'next/link';
import { routes } from '@/nav';
import { getErrorMessage, getErrorTitle } from '@tornotron/echno-core';
import {
  useDeleteLabour,
  useLabourById,
} from '@tornotron/echno-core/labour/hooks';
import {
  EmploymentType,
  LabourStatus,
  SkillLevel,
} from '@tornotron/echno-core/labour/types';
import { toast } from '@/lib/styles/toast-styles';
import {
  Empty,
  EmptyErrorMedia,
  EmptyHeader,
  EmptyTitle,
  EmptyDescription,
} from '@/components/shadcn/empty';
import {
  LABOUR_DELETE_ACCESS,
  LABOUR_EDIT_ACCESS,
  LABOUR_READ_ACCESS,
} from '@/nav/access/roles';
import { useCan } from '@/hooks/use-can';
import { ConfirmDialog } from '@/features/access/components/confirm-dialog';

const typeLabels: Record<EmploymentType, string> = {
  [EmploymentType.DAILY_WAGE]: 'Daily Wage',
  [EmploymentType.MONTHLY]: 'Monthly',
  [EmploymentType.CONTRACT]: 'Contract',
  [EmploymentType.PIECE_RATE]: 'Piece Rate',
};

const statusClassMap: Record<LabourStatus, string> = {
  [LabourStatus.ACTIVE]:
    'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300',
  [LabourStatus.INACTIVE]:
    'bg-zinc-100 text-zinc-700 dark:bg-zinc-900 dark:text-zinc-300',
  [LabourStatus.ON_LEAVE]:
    'bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300',
  [LabourStatus.TERMINATED]:
    'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300',
};

const statusLabels: Record<LabourStatus, string> = {
  [LabourStatus.ACTIVE]: 'Active',
  [LabourStatus.INACTIVE]: 'Inactive',
  [LabourStatus.ON_LEAVE]: 'On Leave',
  [LabourStatus.TERMINATED]: 'Terminated',
};

const skillLevelLabels: Record<SkillLevel, string> = {
  [SkillLevel.UNSKILLED]: 'Unskilled',
  [SkillLevel.SEMI_SKILLED]: 'Semi-Skilled',
  [SkillLevel.SKILLED]: 'Skilled',
  [SkillLevel.HIGHLY_SKILLED]: 'Highly Skilled',
};

function formatDate(dateString: string | undefined): string {
  if (!dateString) return '—';
  const date = new Date(dateString);
  return Number.isNaN(date.getTime()) ? '—' : format(date, 'MMM dd, yyyy');
}

interface PageProps {
  params: Promise<{ id: string }>;
}

function LabourDetailPageContent({ params }: PageProps) {
  const router = useRouter();
  const { id } = use(params);
  const labourId = Number.parseInt(id);
  const { data: labour, isLoading, isError } = useLabourById(labourId);
  const deleteLabour = useDeleteLabour();
  const { allowed: canDelete } = useCan(LABOUR_DELETE_ACCESS);
  const { allowed: canEdit } = useCan(LABOUR_EDIT_ACCESS);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-zinc-400" />
      </div>
    );
  }

  if (isError || !labour) {
    return (
      <Empty variant="default">
        <EmptyErrorMedia>
          <HardHat className="size-6" />
        </EmptyErrorMedia>
        <EmptyHeader>
          <EmptyTitle>Labour record not found</EmptyTitle>
          <EmptyDescription>
            This record may have been deleted or does not exist.
          </EmptyDescription>
        </EmptyHeader>
        <Button asChild>
          <Link href={routes.thirdParty.labour.href}>Back to Labour</Link>
        </Button>
      </Empty>
    );
  }

  const handleDelete = () => {
    deleteLabour.mutate(labour.id, {
      onSuccess: () => {
        toast.success('Labour Deleted', {
          description: 'The labour record has been deleted successfully',
        });
        router.push(routes.thirdParty.labour.href);
      },
      onError: (error) => {
        setConfirmingDelete(false);
        toast.error(getErrorTitle(error, 'Failed to Delete Labour'), {
          description: getErrorMessage(error),
        });
      },
    });
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title={labour.fullName ?? 'Labour Record'}
        description={`Labour ID: ${labour.labourId ?? '—'}`}
        badge={
          labour.status && (
            <Badge className={statusClassMap[labour.status]}>
              {statusLabels[labour.status]}
            </Badge>
          )
        }
        actions={
          <>
            {canEdit && (
              <Button variant="outline" size="sm" asChild>
                <Link href={routes.thirdParty.labour.detail(labour.id).edit}>
                  <Edit className="mr-2 h-4 w-4" />
                  Edit
                </Link>
              </Button>
            )}
            {canDelete && (
              <Button
                variant="outline"
                size="sm"
                className="text-red-600 hover:text-red-700"
                onClick={() => setConfirmingDelete(true)}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete
              </Button>
            )}
          </>
        }
      />

      <ConfirmDialog
        open={confirmingDelete}
        onOpenChange={setConfirmingDelete}
        title="Delete labour record?"
        description={`${labour.fullName ?? 'This labour record'} will be permanently deleted. This cannot be undone.`}
        confirmLabel="Delete"
        onConfirm={handleDelete}
        pending={deleteLabour.isPending}
      />

      <DetailSummary
        title="Labour details"
        data-testid="labour-details"
        facts={[
          { label: 'Trade', value: labour.specialization },
          { label: 'Project', value: labour.currentProjectName },
          {
            label: 'Joined',
            value: labour.joiningDate
              ? formatDate(labour.joiningDate)
              : undefined,
          },
          { label: 'Contractor', value: labour.contractorName },
        ]}
      >
        <DetailFieldGrid>
          <DetailField label="Full Name" icon={User}>
            {labour.fullName ?? '—'}
          </DetailField>
          <DetailField label="Labour ID">{labour.labourId ?? '—'}</DetailField>
          <DetailField label="Phone" icon={Phone}>
            <PhoneDisplay value={labour.phoneNumber} asLink />
          </DetailField>
          <DetailField label="Email" icon={Mail}>
            {labour.email ?? 'N/A'}
          </DetailField>
          <DetailField label="Address" icon={MapPin}>
            {labour.address ?? '—'}
          </DetailField>
          <DetailField label="Trade/Specialization" icon={HardHat}>
            {labour.specialization ?? '—'}
          </DetailField>
          <DetailField label="Skill Level">
            {labour.skillLevel ? skillLevelLabels[labour.skillLevel] : '—'}
          </DetailField>
          <DetailField label="Employment Type">
            {labour.employmentType ? typeLabels[labour.employmentType] : '—'}
          </DetailField>
          <DetailField label="Joining Date" icon={Calendar}>
            {formatDate(labour.joiningDate)}
          </DetailField>
          <DetailField label="Current Project">
            {labour.currentProjectName ?? '—'}
          </DetailField>
          {labour.contractorName && (
            <DetailField label="Contractor">
              {labour.contractorName}
              <PhoneDisplay
                value={labour.contractorPhone}
                asLink
                className="text-zinc-500 dark:text-zinc-500"
              />
            </DetailField>
          )}
          <DetailField label="Emergency Contact" icon={User}>
            {labour.emergencyContactName ?? 'Not provided'}
          </DetailField>
          <DetailField label="Emergency Phone" icon={Phone}>
            <PhoneDisplay value={labour.emergencyContactNumber} asLink />
          </DetailField>
          {labour.bankName && (
            <DetailField label="Bank">{labour.bankName}</DetailField>
          )}
          {labour.bankAccountNumber && (
            <DetailField label="Account Number">
              {labour.bankAccountNumber}
            </DetailField>
          )}
          {(labour.bankName || labour.bankAccountNumber) && labour.ifscCode && (
            <DetailField label="IFSC Code">{labour.ifscCode}</DetailField>
          )}
          {labour.additionalNotes && (
            <DetailField
              label="Additional Notes"
              className="sm:col-span-2 lg:col-span-3"
            >
              <span className="whitespace-pre-wrap">
                {labour.additionalNotes}
              </span>
            </DetailField>
          )}
        </DetailFieldGrid>
      </DetailSummary>

      <StatTileGrid className="xl:grid-cols-4">
        <StatTile
          label="Outstanding"
          icon={DollarSign}
          tone={(labour.totalDue ?? 0) > 0 ? 'amber' : 'neutral'}
          value={`₹${(labour.totalDue ?? 0).toLocaleString()}`}
        />
        <StatTile
          label="Daily Rate"
          value={labour.dailyRate ? `₹${labour.dailyRate}` : '—'}
        />
        <StatTile
          label="Overtime Rate"
          value={labour.overTimeRate ? `₹${labour.overTimeRate}/hr` : '—'}
        />
        <StatTile
          label="Estimated Monthly"
          value={`₹${((labour.dailyRate ?? 0) * 26).toLocaleString()}`}
        />
      </StatTileGrid>
    </div>
  );
}

export default function LabourDetailPage(
  props: Parameters<typeof LabourDetailPageContent>[0]
) {
  return (
    <AccessGate
      config={LABOUR_READ_ACCESS}
      subject="view labour records"
      allowed="roles your organization has given this permission"
      backHref={routes.thirdParty.href}
      backLabel="Back to Third Party"
    >
      <LabourDetailPageContent {...props} />
    </AccessGate>
  );
}
