'use client';

/**
 * The organization's Earned Leave rules: which leave policy is the Earned
 * Leave, accrual by days worked, and encashment. Anyone who reads leave sees
 * them; only someone who maintains leave policies can change them.
 */
import { useState } from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/shadcn/card';
import { Alert, AlertDescription } from '@/components/shadcn/alert';
import { Button } from '@/components/shadcn/button';
import { Input } from '@/components/shadcn/input';
import { Label } from '@/components/shadcn/label';
import { Switch } from '@/components/shadcn/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/shadcn/select';
import { toast } from '@/lib/styles/toast-styles';
import { getErrorMessage, getErrorTitle } from '@tornotron/echno-core';
import {
  useAllLeavePolicies,
  useEarnedLeaveSettings,
  useUpdateEarnedLeaveSettings,
} from '@tornotron/echno-core/leave/hooks';
import { useCan } from '@/hooks/use-can';
import {
  LEAVE_POLICIES_MAINTAIN_ACCESS,
  LEAVE_READ_ACCESS,
} from '@/nav/access/roles';
import {
  formToSettingsRequest,
  formatMonthOf,
  settingsToForm,
  type EarnedLeaveSettingsForm,
} from '@/features/leave/lib/earned-leave';

export function EarnedLeaveSettingsCard() {
  const { allowed: canRead, isLoading: readLoading } =
    useCan(LEAVE_READ_ACCESS);
  const { allowed: canEdit } = useCan(LEAVE_POLICIES_MAINTAIN_ACCESS);
  const { data: settings, isLoading, error } = useEarnedLeaveSettings(canRead);
  const { data: policies } = useAllLeavePolicies();
  const save = useUpdateEarnedLeaveSettings();

  // Unsaved edits. Until there are any, the form shows the saved settings.
  const [draft, setDraft] = useState<EarnedLeaveSettingsForm | null>(null);
  const [problem, setProblem] = useState<string | undefined>();
  const form = draft ?? (settings ? settingsToForm(settings) : null);

  if (readLoading || (canRead && isLoading)) {
    return (
      <Card>
        <CardContent className="flex justify-center py-8">
          <Loader2 className="text-muted-foreground h-6 w-6 animate-spin" />
        </CardContent>
      </Card>
    );
  }
  if (!canRead) return null;
  if (error || !form || !settings) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          The Earned Leave settings could not be loaded.
        </AlertDescription>
      </Alert>
    );
  }

  const set = <K extends keyof EarnedLeaveSettingsForm>(
    key: K,
    value: EarnedLeaveSettingsForm[K]
  ) => {
    setDraft({ ...form, [key]: value });
    setProblem(undefined);
  };

  const handleSave = () => {
    const result = formToSettingsRequest(form);
    if (result.error !== undefined) {
      setProblem(result.error);
      return;
    }
    save.mutate(result.request, {
      onSuccess: () => {
        setDraft(null);
        toast.success('Earned Leave settings saved');
      },
      onError: (err) =>
        toast.error(
          getErrorTitle(err, 'Could not save the Earned Leave settings'),
          {
            description: getErrorMessage(err),
          }
        ),
    });
  };

  const readOnly = !canEdit;
  const accrualFrom = formatMonthOf(settings.accrualFrom);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-semibold">Earned Leave</CardTitle>
        <CardDescription className="text-xs">
          Earned Leave accrues by the days an employee works, and can be paid
          out once the balance reaches a threshold.
          {readOnly &&
            ' Only someone who maintains leave policies can change these.'}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="el-policy">Earned Leave policy</Label>
          <Select
            value={form.leavePolicyId}
            onValueChange={(value) => set('leavePolicyId', value)}
            disabled={readOnly}
          >
            <SelectTrigger id="el-policy" className="w-full sm:w-80">
              <SelectValue placeholder="Choose a leave policy" />
            </SelectTrigger>
            <SelectContent>
              {(policies ?? []).map((p) => (
                <SelectItem key={p.id} value={String(p.id)}>
                  {p.leaveTypeName || p.leaveTypeCode}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <section className="space-y-3 rounded-lg border p-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <Label htmlFor="el-accrual">Accrue by days worked</Label>
              <p className="text-muted-foreground text-xs">
                While on, the policy&apos;s own monthly accrual stops and each
                closed month is credited by the days worked.
              </p>
            </div>
            <Switch
              id="el-accrual"
              checked={form.accrualEnabled}
              onCheckedChange={(checked) => set('accrualEnabled', checked)}
              disabled={readOnly}
            />
          </div>
          <div className="flex flex-wrap items-end gap-2 text-sm">
            <div className="space-y-1">
              <Label htmlFor="el-accrual-days" className="text-xs">
                Days credited
              </Label>
              <Input
                id="el-accrual-days"
                type="number"
                step="0.25"
                min="0.25"
                className="w-24"
                value={form.accrualDays}
                onChange={(e) => set('accrualDays', e.target.value)}
                disabled={readOnly}
              />
            </div>
            <span className="pb-2">for every</span>
            <div className="space-y-1">
              <Label htmlFor="el-accrual-per" className="text-xs">
                Days worked
              </Label>
              <Input
                id="el-accrual-per"
                type="number"
                step="1"
                min="1"
                className="w-24"
                value={form.accrualPerDaysWorked}
                onChange={(e) => set('accrualPerDaysWorked', e.target.value)}
                disabled={readOnly}
              />
            </div>
            <span className="pb-2">days worked</span>
          </div>
          <p className="text-muted-foreground text-xs">
            Accrues by days worked from:{' '}
            <span className="text-foreground font-medium">
              {accrualFrom || 'not started'}
            </span>
          </p>
        </section>

        <section className="space-y-3 rounded-lg border p-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <Label htmlFor="el-encashment">Allow encashment</Label>
              <p className="text-muted-foreground text-xs">
                Employees can ask to be paid for Earned Leave days once their
                balance reaches the threshold.
              </p>
            </div>
            <Switch
              id="el-encashment"
              checked={form.encashmentEnabled}
              onCheckedChange={(checked) => set('encashmentEnabled', checked)}
              disabled={readOnly}
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="el-threshold" className="text-xs">
                Balance needed before asking (days)
              </Label>
              <Input
                id="el-threshold"
                type="number"
                step="0.5"
                min="0"
                value={form.encashmentThreshold}
                onChange={(e) => set('encashmentThreshold', e.target.value)}
                disabled={readOnly}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="el-max" className="text-xs">
                Most days per request (blank for no cap)
              </Label>
              <Input
                id="el-max"
                type="number"
                step="0.5"
                min="0.5"
                value={form.encashmentMaxDaysPerRequest}
                onChange={(e) =>
                  set('encashmentMaxDaysPerRequest', e.target.value)
                }
                disabled={readOnly}
              />
            </div>
          </div>
        </section>

        {problem && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{problem}</AlertDescription>
          </Alert>
        )}

        {canEdit && (
          <div className="flex justify-end">
            <Button onClick={handleSave} disabled={save.isPending}>
              {save.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Save Earned Leave settings
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
