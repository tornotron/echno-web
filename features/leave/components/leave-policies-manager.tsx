'use client';

import { useState } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/shadcn/card';
import { Button } from '@/components/shadcn/button';
import { useCan } from '@/hooks/use-can';
import {
  LEAVE_POLICIES_MAINTAIN_ACCESS,
  LEAVE_POLICY_CREATE_ACCESS,
} from '@/nav/access/roles';
import { Badge } from '@/components/shadcn/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/shadcn/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/shadcn/dialog';
import { Input } from '@/components/shadcn/input';
import { Label } from '@/components/shadcn/label';
import { Textarea } from '@/components/shadcn/textarea';
import { Switch } from '@/components/shadcn/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/shadcn/select';
import { useAllLeavePolicies } from '@tornotron/echno-core/leave/hooks';
import {
  useCreateLeavePolicy,
  useUpdateLeavePolicy,
  useDeleteLeavePolicy,
  useActivateLeavePolicy,
} from '@/hooks/leave/use-leave-mutations';
import {
  AccrualMethod,
  LeaveApproverRole,
  LeavePolicy,
  UpdateLeavePolicyRequest,
  CreateLeavePolicyRequest,
  WeekendHolidayTreatment,
  getAccrualMethodLabel,
  getLeaveApproverRoleLabel,
  getWeekendHolidayTreatmentLabel,
} from '@tornotron/echno-core/leave/types';
import {
  Plus,
  Edit,
  Trash2,
  CheckCircle2,
  XCircle,
  Loader2,
} from 'lucide-react';
import { Separator } from '@/components/shadcn/separator';
import { ConfirmationDialog } from '@/features/leave/components/confirmation-dialog';
import {
  carryForwardLimitError,
  formatCarryForwardLimit,
} from '@/features/leave/lib/carry-forward';
import { EmptyState } from '@/components/common';
import { FileText } from 'lucide-react';

/**
 * Who a leave type is offered to.
 *
 * The stored value is compared against the employee record's gender, which the
 * registration form writes in title case ("Female"). The comparison on the server
 * ignores case, so these code-style values match either way round.
 */
const APPLICABLE_GENDER_OPTIONS: ReadonlyArray<{
  value: string;
  label: string;
}> = [
  { value: 'ALL', label: 'All employees' },
  { value: 'FEMALE', label: 'Female employees only' },
  { value: 'MALE', label: 'Male employees only' },
  { value: 'OTHER', label: 'Employees recorded as other' },
];

interface LeavePoliciesManagerProps {
  organizationId: number;
}

/**
 * A new policy. A rule that may be empty starts empty, so nothing is stored
 * that was not asked for. `null` is an empty field.
 */
const EMPTY_FORM = {
  leaveTypeCode: '',
  leaveTypeName: '',
  description: '',
  annualQuota: 12 as number | null,
  accrualRatePerMonth: null as number | null,
  carryForwardLimit: 5 as number | null,
  carryForwardExpiryMonths: 3 as number | null,
  minDaysPerRequest: 0.5 as number | null,
  maxDaysPerRequest: null as number | null,
  advanceNoticeDays: 0 as number | null,
  requiresAttachment: false,
  applicableGenders: 'ALL',
  minServiceMonths: 0,
  allowHalfDay: true,
  isPaid: true,
  supportingDocumentNote: '',
  accrualMethod: AccrualMethod.MONTHLY,
  weekendHolidayTreatment: WeekendHolidayTreatment.CHARGE_ALL_DAYS,
  approverRole: LeaveApproverRole.REPORTING_MANAGER,
};

type PolicyFormData = typeof EMPTY_FORM;

const numberOrNull = (value: string) =>
  value === '' ? null : Number.parseFloat(value);

/** The text fields the backend may store empty; clearing one sends null. */
const NULLABLE_TEXT = new Set<string>([
  'description',
  'supportingDocumentNote',
]);

/**
 * The fields that differ from the opened form. An emptied text field is sent
 * as null only where the column allows it; the name is required, and Save is
 * withheld while it is blank.
 */
function changedFields(
  opened: PolicyFormData,
  form: PolicyFormData
): UpdateLeavePolicyRequest {
  return Object.fromEntries(
    Object.entries(form)
      .filter(([key, value]) => value !== opened[key as keyof PolicyFormData])
      .map(([key, value]) => [
        key,
        value === '' && NULLABLE_TEXT.has(key) ? null : value,
      ])
  );
}

export function LeavePoliciesManager({
  organizationId,
}: LeavePoliciesManagerProps) {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [editingPolicy, setEditingPolicy] = useState<LeavePolicy | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [deactivatingPolicyId, setDeactivatingPolicyId] = useState<
    number | null
  >(null);

  const { data: policies, isLoading } = useAllLeavePolicies();
  const createMutation = useCreateLeavePolicy();
  const { allowed: canCreatePolicy } = useCan(LEAVE_POLICY_CREATE_ACCESS);
  // Editing, deactivating and activating a policy are leave-policies:maintain.
  const { allowed: canMaintain } = useCan(LEAVE_POLICIES_MAINTAIN_ACCESS);
  const updateMutation = useUpdateLeavePolicy();
  const deleteMutation = useDeleteLeavePolicy();
  const activateMutation = useActivateLeavePolicy();

  const [formData, setFormData] = useState(EMPTY_FORM);
  // The form as the edit dialog opened it, so a save sends only what changed.
  const [openedForm, setOpenedForm] = useState(EMPTY_FORM);

  const resetForm = () => setFormData(EMPTY_FORM);

  const handleCreate = () => {
    const { annualQuota } = formData;
    if (annualQuota === null) return;

    createMutation.mutate(
      {
        organizationId,
        // An empty field is left out, and the backend applies its own default.
        ...(Object.fromEntries(
          Object.entries(formData).filter(
            ([, value]) => value !== null && value !== ''
          )
        ) as Omit<CreateLeavePolicyRequest, 'organizationId'>),
        leaveTypeCode: formData.leaveTypeCode,
        leaveTypeName: formData.leaveTypeName,
        annualQuota,
      },
      {
        onSuccess: () => {
          setIsCreateDialogOpen(false);
          resetForm();
        },
      }
    );
  };

  const handleEdit = () => {
    if (!editingPolicy) return;

    updateMutation.mutate(
      {
        policyId: editingPolicy.id,
        updates: changedFields(openedForm, formData),
      },
      {
        onSuccess: () => {
          setIsEditDialogOpen(false);
          setEditingPolicy(null);
          resetForm();
        },
      }
    );
  };

  const handleDelete = (policyId: number) => {
    setDeactivatingPolicyId(policyId);
  };

  const handleConfirmDeactivate = () => {
    if (deactivatingPolicyId === null) return;

    deleteMutation.mutate(deactivatingPolicyId, {
      onSuccess: () => {
        setDeactivatingPolicyId(null);
      },
      onError: () => {
        setDeactivatingPolicyId(null);
      },
    });
  };

  const handleActivate = (policyId: number) => {
    activateMutation.mutate(policyId);
  };

  const openEditDialog = (policy: LeavePolicy) => {
    setEditingPolicy(policy);
    const opened: PolicyFormData = {
      leaveTypeCode: policy.leaveTypeCode,
      leaveTypeName: policy.leaveTypeName,
      description: policy.description ?? '',
      annualQuota: policy.annualQuota,
      accrualRatePerMonth: policy.accrualRatePerMonth,
      carryForwardLimit: policy.carryForwardLimit ?? null,
      carryForwardExpiryMonths: policy.carryForwardExpiryMonths ?? null,
      minDaysPerRequest: policy.minDaysPerRequest,
      maxDaysPerRequest: policy.maxDaysPerRequest ?? null,
      advanceNoticeDays: policy.advanceNoticeDays,
      requiresAttachment: policy.requiresAttachment,
      applicableGenders: policy.applicableGenders,
      minServiceMonths: policy.minServiceMonths,
      allowHalfDay: policy.allowHalfDay,
      isPaid: policy.isPaid,
      supportingDocumentNote: policy.supportingDocumentNote ?? '',
      accrualMethod: policy.accrualMethod,
      weekendHolidayTreatment: policy.weekendHolidayTreatment,
      approverRole: policy.approverRole,
    };
    setOpenedForm(opened);
    setFormData(opened);
    setIsEditDialogOpen(true);
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-semibold">
            Leave Policies
          </CardTitle>
          <CardDescription className="text-xs">
            Loading leave policies...
          </CardDescription>
        </CardHeader>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin text-zinc-500" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-sm font-semibold">
              Leave Policies
            </CardTitle>
            <CardDescription className="text-xs">
              Manage leave types and their rules for your organization
            </CardDescription>
          </div>
          {canCreatePolicy && (
            <Dialog
              open={isCreateDialogOpen}
              onOpenChange={setIsCreateDialogOpen}
            >
              <DialogTrigger asChild>
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Add Policy
                </Button>
              </DialogTrigger>
              <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Create Leave Policy</DialogTitle>
                  <DialogDescription>
                    Define a new leave type with its rules and quotas.
                  </DialogDescription>
                </DialogHeader>
                <PolicyForm formData={formData} setFormData={setFormData} />
                <DialogFooter>
                  <Button
                    variant="outline"
                    onClick={() => setIsCreateDialogOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleCreate}
                    disabled={
                      createMutation.isPending ||
                      formData.leaveTypeName.trim() === '' ||
                      formData.leaveTypeCode.trim() === '' ||
                      formData.annualQuota === null ||
                      carryForwardLimitError(formData.carryForwardLimit) !==
                        null
                    }
                  >
                    {createMutation.isPending && (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    )}
                    Create Policy
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {policies && policies.length > 0 ? (
          <>
            {/* Mobile Card View */}
            <div className="space-y-3 md:hidden">
              {policies.map((policy) => (
                <Card key={policy.id}>
                  <CardContent>
                    <div className="mb-2 flex items-start justify-between gap-2">
                      <div>
                        <p className="font-medium">
                          {policy.leaveTypeName}
                          {!policy.isPaid && (
                            <Badge variant="outline" className="ml-2">
                              Unpaid
                            </Badge>
                          )}
                        </p>
                        <code className="text-xs text-zinc-500 dark:text-zinc-400">
                          {policy.leaveTypeCode}
                        </code>
                      </div>
                      <Badge
                        variant={policy.isActive ? 'default' : 'secondary'}
                      >
                        {policy.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </div>
                    <div className="mb-3 grid grid-cols-2 gap-2 text-sm">
                      <div>
                        <p className="text-zinc-500 dark:text-zinc-400">
                          Annual Quota
                        </p>
                        <p className="font-medium">{policy.annualQuota} days</p>
                      </div>
                      <div>
                        <p className="text-zinc-500 dark:text-zinc-400">
                          Carry Forward
                        </p>
                        <p className="font-medium">
                          {formatCarryForwardLimit(policy.carryForwardLimit)}
                        </p>
                      </div>
                    </div>
                    {canMaintain && (
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1"
                          onClick={() => openEditDialog(policy)}
                        >
                          <Edit className="mr-1 h-4 w-4" />
                          Edit
                        </Button>
                        {policy.isActive ? (
                          <Button
                            variant="outline"
                            size="sm"
                            className="flex-1"
                            onClick={() => handleDelete(policy.id)}
                          >
                            <Trash2 className="mr-1 h-4 w-4" />
                            Deactivate
                          </Button>
                        ) : (
                          <Button
                            variant="outline"
                            size="sm"
                            className="flex-1"
                            onClick={() => handleActivate(policy.id)}
                          >
                            <CheckCircle2 className="mr-1 h-4 w-4" />
                            Activate
                          </Button>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Desktop Table View */}
            <div className="hidden rounded-lg border md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Leave Type</TableHead>
                    <TableHead>Code</TableHead>
                    <TableHead>Annual Quota</TableHead>
                    <TableHead>Carry Forward</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {policies.map((policy) => (
                    <TableRow key={policy.id}>
                      <TableCell className="font-medium">
                        {policy.leaveTypeName}
                        {!policy.isPaid && (
                          <Badge variant="outline" className="ml-2">
                            Unpaid
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <code className="rounded-sm bg-zinc-100 px-2 py-1 text-sm dark:bg-zinc-800">
                          {policy.leaveTypeCode}
                        </code>
                      </TableCell>
                      <TableCell>{policy.annualQuota} days</TableCell>
                      <TableCell>
                        {formatCarryForwardLimit(policy.carryForwardLimit)}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={policy.isActive ? 'default' : 'secondary'}
                        >
                          {policy.isActive ? (
                            <>
                              <CheckCircle2 className="mr-1 h-3 w-3" />
                              Active
                            </>
                          ) : (
                            <>
                              <XCircle className="mr-1 h-3 w-3" />
                              Inactive
                            </>
                          )}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        {canMaintain && (
                          <div className="flex justify-end gap-2">
                            <Button
                              aria-label="Edit"
                              variant="ghost"
                              size="sm"
                              onClick={() => openEditDialog(policy)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            {policy.isActive ? (
                              <Button
                                aria-label="Delete"
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDelete(policy.id)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            ) : (
                              <Button
                                aria-label="Activate policy"
                                variant="ghost"
                                size="sm"
                                onClick={() => handleActivate(policy.id)}
                              >
                                <CheckCircle2 className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </>
        ) : (
          <EmptyState
            icon={FileText}
            title="No leave policies yet"
            description="A policy sets how many days of each leave type people get. Create the first one to let them apply."
          />
        )}

        {/* Deactivation Confirmation Dialog */}
        <ConfirmationDialog
          open={deactivatingPolicyId !== null}
          onOpenChange={(open) => {
            if (!open) setDeactivatingPolicyId(null);
          }}
          title="Deactivate Leave Policy"
          description="Are you sure you want to deactivate this policy? Employees will no longer be able to apply for this leave type."
          confirmLabel="Deactivate"
          variant="destructive"
          onConfirm={handleConfirmDeactivate}
          isLoading={deleteMutation.isPending}
        />

        {/* Edit Dialog */}
        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
          <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Edit Leave Policy</DialogTitle>
              <DialogDescription>
                Update the leave policy settings.
              </DialogDescription>
            </DialogHeader>
            <PolicyForm
              formData={formData}
              setFormData={setFormData}
              codeLocked
            />
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setIsEditDialogOpen(false);
                  setEditingPolicy(null);
                  resetForm();
                }}
              >
                Cancel
              </Button>
              <Button
                onClick={handleEdit}
                disabled={
                  updateMutation.isPending ||
                  formData.leaveTypeName.trim() === '' ||
                  formData.annualQuota === null ||
                  carryForwardLimitError(formData.carryForwardLimit) !== null
                }
              >
                {updateMutation.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Update Policy
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}

interface PolicyFormProps {
  formData: PolicyFormData;
  setFormData: (data: PolicyFormProps['formData']) => void;
  /** An existing policy keeps its code; the update endpoint takes none. */
  codeLocked?: boolean;
}

function PolicyForm({
  formData,
  setFormData,
  codeLocked = false,
}: PolicyFormProps) {
  const limitError = carryForwardLimitError(formData.carryForwardLimit);

  return (
    <div className="space-y-6 py-4">
      {/* Basic Information */}
      <div>
        <h4 className="text-muted-foreground mb-3 text-sm font-medium">
          Basic Information
        </h4>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="leaveTypeName">Leave Type Name *</Label>
            <Input
              id="leaveTypeName"
              value={formData.leaveTypeName}
              onChange={(e) =>
                setFormData({ ...formData, leaveTypeName: e.target.value })
              }
              placeholder="Casual Leave"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="leaveTypeCode">Code *</Label>
            <Input
              id="leaveTypeCode"
              value={formData.leaveTypeCode}
              onChange={(e) =>
                setFormData({ ...formData, leaveTypeCode: e.target.value })
              }
              placeholder="CL"
              readOnly={codeLocked}
              aria-describedby={codeLocked ? 'leaveTypeCodeHint' : undefined}
              className={codeLocked ? 'bg-muted' : undefined}
            />
            {codeLocked && (
              <p
                id="leaveTypeCodeHint"
                className="text-muted-foreground text-xs"
              >
                The code is fixed once the policy is created.
              </p>
            )}
          </div>
        </div>
        <div className="mt-4 space-y-2">
          <Label htmlFor="description">Description</Label>
          <Textarea
            id="description"
            value={formData.description}
            onChange={(e) =>
              setFormData({ ...formData, description: e.target.value })
            }
            placeholder="For personal matters..."
          />
        </div>
      </div>

      <Separator />

      {/* Quota & Accrual */}
      <div>
        <h4 className="text-muted-foreground mb-3 text-sm font-medium">
          Quota & Accrual
        </h4>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="annualQuota">Annual Quota (days) *</Label>
            <Input
              id="annualQuota"
              type="number"
              step="0.5"
              value={formData.annualQuota ?? ''}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  annualQuota: numberOrNull(e.target.value),
                })
              }
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="accrualRatePerMonth">
              Accrual Rate (per month)
            </Label>
            <Input
              id="accrualRatePerMonth"
              type="number"
              placeholder="From the annual quota"
              step="0.1"
              value={formData.accrualRatePerMonth ?? ''}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  accrualRatePerMonth: numberOrNull(e.target.value),
                })
              }
            />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="accrualMethod">Accrual Method</Label>
            <Select
              value={formData.accrualMethod}
              onValueChange={(value) =>
                setFormData({
                  ...formData,
                  accrualMethod: value as AccrualMethod,
                })
              }
            >
              <SelectTrigger id="accrualMethod" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.values(AccrualMethod).map((method) => (
                  <SelectItem key={method} value={method}>
                    {getAccrualMethodLabel(method)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-muted-foreground text-xs">
              Monthly credits one twelfth of the quota each month of service. In
              full on qualifying credits the whole quota once the minimum
              service is met, which is how maternity and paternity leave work.
            </p>
          </div>
        </div>
      </div>

      <Separator />

      {/* Carry Forward */}
      <div>
        <h4 className="text-muted-foreground mb-3 text-sm font-medium">
          Carry Forward
        </h4>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="carryForwardLimit">
              Carry Forward Limit (days)
            </Label>
            <Input
              id="carryForwardLimit"
              type="number"
              step="0.5"
              min={0}
              placeholder="No limit"
              aria-invalid={limitError !== null}
              value={formData.carryForwardLimit ?? ''}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  carryForwardLimit:
                    e.target.value === ''
                      ? null
                      : Number.parseFloat(e.target.value),
                })
              }
            />
            {limitError ? (
              <p className="text-destructive text-xs">{limitError}</p>
            ) : (
              <p className="text-muted-foreground text-xs">
                Leave empty for no limit. 0 carries nothing forward.
              </p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="carryForwardExpiryMonths">
              Carry Forward Expiry (months)
            </Label>
            <Input
              id="carryForwardExpiryMonths"
              type="number"
              min={0}
              placeholder="Never expires"
              value={formData.carryForwardExpiryMonths ?? ''}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  carryForwardExpiryMonths:
                    e.target.value === ''
                      ? null
                      : Number.parseInt(e.target.value, 10),
                })
              }
            />
            <p className="text-muted-foreground text-xs">
              Leave empty if carried days never expire.
            </p>
          </div>
        </div>
      </div>

      <Separator />

      {/* Request Rules */}
      <div>
        <h4 className="text-muted-foreground mb-3 text-sm font-medium">
          Request Rules
        </h4>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="minDaysPerRequest">Min Days per Request</Label>
            <Input
              id="minDaysPerRequest"
              type="number"
              step="0.5"
              value={formData.minDaysPerRequest ?? ''}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  minDaysPerRequest: numberOrNull(e.target.value),
                })
              }
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="maxDaysPerRequest">Max Days per Request</Label>
            <Input
              id="maxDaysPerRequest"
              type="number"
              placeholder="No limit"
              step="0.5"
              value={formData.maxDaysPerRequest ?? ''}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  maxDaysPerRequest: numberOrNull(e.target.value),
                })
              }
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="advanceNoticeDays">Advance Notice (days)</Label>
            <Input
              id="advanceNoticeDays"
              type="number"
              value={formData.advanceNoticeDays ?? ''}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  advanceNoticeDays: numberOrNull(e.target.value),
                })
              }
            />
          </div>
        </div>
      </div>

      <Separator />

      {/* Eligibility. Without these two fields every policy had to be left open to
          everyone, which is why maternity leave appeared on every employee's balance. */}
      <div>
        <h4 className="text-muted-foreground mb-3 text-sm font-medium">
          Eligibility
        </h4>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="applicableGenders">Applies To</Label>
            <Select
              value={formData.applicableGenders}
              onValueChange={(value) =>
                setFormData({ ...formData, applicableGenders: value })
              }
            >
              <SelectTrigger id="applicableGenders" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {APPLICABLE_GENDER_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-muted-foreground text-xs">
              Only employees of this gender are offered the leave type.
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="minServiceMonths">Minimum Service (months)</Label>
            <Input
              id="minServiceMonths"
              type="number"
              min={0}
              value={formData.minServiceMonths}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  minServiceMonths: Number.parseInt(e.target.value) || 0,
                })
              }
            />
            <p className="text-muted-foreground text-xs">
              How long an employee must have been with the organization before
              the leave type is offered. Leave at 0 for no waiting period.
            </p>
          </div>
        </div>
      </div>

      <Separator />

      {/* Approval and deduction */}
      <div>
        <h4 className="text-muted-foreground mb-3 text-sm font-medium">
          Approval &amp; Deduction
        </h4>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="approverRole">Approved By</Label>
            <Select
              value={formData.approverRole}
              onValueChange={(value) =>
                setFormData({
                  ...formData,
                  approverRole: value as LeaveApproverRole,
                })
              }
            >
              <SelectTrigger id="approverRole" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.values(LeaveApproverRole).map((role) => (
                  <SelectItem key={role} value={role}>
                    {getLeaveApproverRoleLabel(role)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-muted-foreground text-xs">
              Reporting manager sends the request to the employee&apos;s
              immediate manager, who decides it or transfers it upward. HR admin
              or system admin sends it to one holder of that role.
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="weekendHolidayTreatment">
              Weekends &amp; Holidays
            </Label>
            <Select
              value={formData.weekendHolidayTreatment}
              onValueChange={(value) =>
                setFormData({
                  ...formData,
                  weekendHolidayTreatment: value as WeekendHolidayTreatment,
                })
              }
            >
              <SelectTrigger id="weekendHolidayTreatment" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.values(WeekendHolidayTreatment).map((treatment) => (
                  <SelectItem key={treatment} value={treatment}>
                    {getWeekendHolidayTreatmentLabel(treatment)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-muted-foreground text-xs">
              Charge all days counts every calendar day. Exclude never charges a
              weekend or holiday. Sandwich charges them only when they fall
              between two leave days.
            </p>
          </div>
        </div>
      </div>

      <Separator />

      {/* Options */}
      <div>
        <h4 className="text-muted-foreground mb-3 text-sm font-medium">
          Options
        </h4>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Label htmlFor="allowHalfDay">Allow Half-Day Leave</Label>
            <Switch
              id="allowHalfDay"
              checked={formData.allowHalfDay}
              onCheckedChange={(checked) =>
                setFormData({ ...formData, allowHalfDay: checked })
              }
            />
          </div>
          <div className="flex items-center justify-between">
            <Label htmlFor="isPaid">Paid Leave</Label>
            <Switch
              id="isPaid"
              checked={formData.isPaid}
              onCheckedChange={(checked) =>
                setFormData({ ...formData, isPaid: checked })
              }
            />
          </div>
          <div className="flex items-center justify-between">
            <Label htmlFor="requiresAttachment">Requires Attachment</Label>
            <Switch
              id="requiresAttachment"
              checked={formData.requiresAttachment}
              onCheckedChange={(checked) =>
                setFormData({ ...formData, requiresAttachment: checked })
              }
            />
          </div>
          {formData.requiresAttachment && (
            <div className="space-y-2">
              <Label htmlFor="supportingDocumentNote">
                Supporting Document
              </Label>
              <Textarea
                id="supportingDocumentNote"
                rows={2}
                maxLength={500}
                placeholder="What the employee should attach, for example a medical certificate"
                value={formData.supportingDocumentNote}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    supportingDocumentNote: e.target.value,
                  })
                }
              />
              <p className="text-muted-foreground text-xs">
                Shown to the employee when they apply.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
