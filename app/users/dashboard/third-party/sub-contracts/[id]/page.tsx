'use client';

import { formatRupeesShort } from '@/lib/utils/currency';
import { Button } from '@/components/shadcn/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/shadcn/card';
import { Badge } from '@/components/shadcn/badge';
import { PhoneDisplay } from '@/components/shadcn/phone-input';
import {
  Edit,
  Loader2,
  Trash2,
  Phone,
  Mail,
  MapPin,
  Briefcase,
  TrendingUp,
  DollarSign,
  User,
  FileText,
  CheckCircle2,
  AlertCircle,
  Clock,
  LucideIcon,
} from 'lucide-react';
import { PageHeader } from '@/components/common';
import {
  DetailField,
  DetailFieldGrid,
  DetailSummary,
} from '@/components/shared/detail-summary';
import { StatTile, StatTileGrid } from '@/components/shared/stat-tiles';
import { format } from 'date-fns';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { ConfirmDialog } from '@/features/access/components/confirm-dialog';
import { toast } from '@/lib/styles/toast-styles';
import { routes } from '@/nav';
import { useDeleteSubContract, useSubContract } from '@/hooks/sub-contracts';
import {
  getContractTypeLabel,
  getContractStatusLabel,
  ContractStatus,
} from '@/types/third-party/sub-contract';

const contractStatusClasses: Record<ContractStatus, string> = {
  [ContractStatus.draft]:
    'bg-zinc-100 text-zinc-700 dark:bg-zinc-900 dark:text-zinc-300',
  [ContractStatus.active]:
    'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300',
  [ContractStatus.onHold]:
    'bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300',
  [ContractStatus.completed]:
    'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300',
  [ContractStatus.terminated]:
    'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300',
  [ContractStatus.expired]:
    'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300',
};
import {
  Empty,
  EmptyErrorMedia,
  EmptyHeader,
  EmptyTitle,
  EmptyDescription,
} from '@/components/shadcn/empty';
import { useCan } from '@/hooks/use-can';
import {
  SUB_CONTRACT_DELETE_ACCESS,
  SUB_CONTRACT_EDIT_ACCESS,
} from '@/nav/access/roles';

const milestoneStatusIcons: Record<string, LucideIcon> = {
  completed: CheckCircle2,
  inProgress: Clock,
  pending: AlertCircle,
  delayed: AlertCircle,
};

const milestoneStatusColors: Record<string, string> = {
  completed: 'text-green-600',
  inProgress: 'text-blue-600',
  pending: 'text-orange-600',
  delayed: 'text-red-600',
};

export default function SubContractDetailPage() {
  // Editing is the project pair's (echno-backend #853); deleting follows
  // construction:delete on the access matrix.
  const { allowed: canWrite } = useCan(SUB_CONTRACT_EDIT_ACCESS);
  const { allowed: canDelete } = useCan(SUB_CONTRACT_DELETE_ACCESS);
  const params = useParams();
  const contractId = Number(params.id);
  const { data: subContract, isLoading, isError } = useSubContract(contractId);
  const router = useRouter();
  const deleteSubContract = useDeleteSubContract();
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const handleDelete = async () => {
    try {
      await deleteSubContract.mutateAsync(contractId);
      toast.success('Sub-contract deleted');
      router.push(routes.thirdParty.subContracts.href);
    } catch (error) {
      setConfirmingDelete(false);
      toast.error('Failed to delete sub-contract', {
        description: error instanceof Error ? error.message : undefined,
      });
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-zinc-400" />
      </div>
    );
  }

  if (isError || !subContract) {
    return (
      <Empty variant="default">
        <EmptyErrorMedia>
          <FileText className="size-6" />
        </EmptyErrorMedia>
        <EmptyHeader>
          <EmptyTitle>Sub-contract not found</EmptyTitle>
          <EmptyDescription>
            This record may have been deleted or does not exist.
          </EmptyDescription>
        </EmptyHeader>
        <Button asChild>
          <Link href={routes.thirdParty.subContracts.href}>
            Back to Sub-Contracts
          </Link>
        </Button>
      </Empty>
    );
  }

  const milestones = subContract.milestones ?? [];
  const completedMilestones = milestones.filter(
    (milestone) => milestone.status === 'completed'
  ).length;

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title={subContract.contractorName}
        description={`Contract ID: ${subContract.contractId}`}
        badge={
          <Badge className={contractStatusClasses[subContract.status]}>
            {getContractStatusLabel(subContract.status)}
          </Badge>
        }
        actions={
          canWrite || canDelete ? (
            <>
              {canWrite && (
                <Button variant="outline" size="sm" asChild>
                  <Link
                    href={
                      routes.thirdParty.subContracts.detail(subContract.id).edit
                    }
                  >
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
          ) : undefined
        }
      />

      <ConfirmDialog
        open={confirmingDelete}
        onOpenChange={setConfirmingDelete}
        title="Delete sub-contract?"
        description={`The contract with ${subContract.contractorName} will be permanently deleted. This cannot be undone.`}
        confirmLabel="Delete"
        onConfirm={() => void handleDelete()}
        pending={deleteSubContract.isPending}
      />

      <DetailSummary
        title="Contract details"
        data-testid="sub-contract-details"
        facts={[
          { label: 'Contact', value: subContract.contactPerson },
          { label: 'Type', value: getContractTypeLabel(subContract.type) },
          {
            label: 'Start',
            value: format(subContract.startDate, 'MMM dd, yyyy'),
          },
          { label: 'End', value: format(subContract.endDate, 'MMM dd, yyyy') },
        ]}
      >
        <DetailFieldGrid>
          <DetailField label="Contractor Name" icon={User}>
            {subContract.contractorName}
          </DetailField>
          <DetailField label="Contract ID">
            {subContract.contractId}
          </DetailField>
          <DetailField label="Contact Person">
            {subContract.contactPerson}
          </DetailField>
          <DetailField label="Phone" icon={Phone}>
            <PhoneDisplay value={subContract.phone} asLink />
          </DetailField>
          <DetailField label="Email" icon={Mail}>
            {subContract.email}
          </DetailField>
          <DetailField label="Contract Type" icon={Briefcase}>
            {getContractTypeLabel(subContract.type)}
          </DetailField>
          <DetailField label="Address" icon={MapPin}>
            {subContract.address}
          </DetailField>
          <DetailField label="Payment Terms">
            <span className="capitalize">{subContract.paymentTerms}</span>
          </DetailField>
          <DetailField label="Start Date">
            {format(subContract.startDate, 'MMM dd, yyyy')}
          </DetailField>
          <DetailField label="End Date">
            {format(subContract.endDate, 'MMM dd, yyyy')}
          </DetailField>
          <DetailField label="Bank Account">
            {subContract.accountNumber}
            <div className="text-sm font-normal text-zinc-500">
              {subContract.bankName}
            </div>
          </DetailField>
          <DetailField label="IFSC Code">{subContract.ifscCode}</DetailField>
          <DetailField label="GST Number" icon={FileText}>
            {subContract.gstNumber}
          </DetailField>
          <DetailField label="PAN Number" icon={FileText}>
            {subContract.panNumber}
          </DetailField>
          <DetailField label="Notes" className="sm:col-span-2 lg:col-span-3">
            {subContract.notes}
          </DetailField>
        </DetailFieldGrid>
      </DetailSummary>

      <StatTileGrid>
        <StatTile
          label="Contract Value"
          icon={DollarSign}
          value={formatRupeesShort(subContract.contractValue)}
        />
        <StatTile
          label="Paid"
          tone="green"
          value={formatRupeesShort(subContract.totalPaid)}
        />
        <StatTile
          label="Pending"
          tone={(subContract.totalDue ?? 0) > 0 ? 'amber' : 'neutral'}
          value={formatRupeesShort(subContract.totalDue)}
        />
        <StatTile
          label="Completion"
          icon={TrendingUp}
          value={`${subContract.completionPercentage}%`}
          hint={
            <span className="mt-1 block h-2 rounded-full bg-zinc-200 dark:bg-zinc-700">
              <span
                className="block h-2 rounded-full bg-blue-500"
                style={{ width: `${subContract.completionPercentage}%` }}
              />
            </span>
          }
        />
        <StatTile
          label="Duration"
          icon={Clock}
          value={`${subContract.duration} days`}
        />
        <StatTile
          label="Milestones"
          icon={CheckCircle2}
          value={milestones.length}
          hint={`${completedMilestones} completed`}
          onClick={() =>
            document
              .querySelector('#sub-contract-milestones')
              ?.scrollIntoView({ behavior: 'smooth' })
          }
        />
      </StatTileGrid>

      {/* The scope is what the contract is for, so it stays on the page. */}
      <Card>
        <CardHeader>
          <CardTitle>Scope of Work</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-base whitespace-pre-wrap text-zinc-900 dark:text-zinc-100">
            {subContract.scope}
          </p>
        </CardContent>
      </Card>

      {/* Project Milestones */}
      <Card id="sub-contract-milestones">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <TrendingUp className="h-5 w-5" />
            <span>Project Milestones</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {milestones.map((milestone, idx) => {
              const StatusIcon =
                milestoneStatusIcons[milestone.status] ?? AlertCircle;
              return (
                <div
                  key={idx}
                  className="rounded-lg border border-zinc-200 p-3 dark:border-zinc-800"
                >
                  <div className="mb-2 flex items-center space-x-2">
                    <StatusIcon
                      className={`h-4 w-4 ${milestoneStatusColors[milestone.status] ?? 'text-zinc-500'}`}
                    />
                    <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                      {milestone.name}
                    </h4>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-zinc-600 dark:text-zinc-400">
                      Due: {format(milestone.targetDate, 'MMM dd, yyyy')}
                    </span>
                    <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                      {milestone.paymentPercentage}% •{' '}
                      {formatRupeesShort(milestone.amount)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
