'use client';

/**
 * One employee's Earned Leave: the balance against the encashment threshold,
 * the months accrued by days worked, and their encashment requests.
 *
 * On the employee's own leave page (`mode="self"`) it also offers the request
 * form and lets them cancel a pending request. On the HR view of an employee
 * (`mode="hr"`) it shows the same figures read-only.
 *
 * Shows nothing until the organization has named a leave policy as its
 * Earned Leave.
 */
import { useState } from 'react';
import { format } from 'date-fns';
import { Info, Loader2 } from 'lucide-react';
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
import { Textarea } from '@/components/shadcn/textarea';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/shadcn/table';
import { Pagination } from '@/components/common';
import { toast } from '@/lib/styles/toast-styles';
import { getErrorMessage, getErrorTitle } from '@tornotron/echno-core';
import {
  useCancelEncashment,
  useEarnedLeaveAccruals,
  useEarnedLeaveSettings,
  useEmployeeBalances,
  useEmployeeEncashments,
  useRequestEncashment,
} from '@tornotron/echno-core/leave/hooks';
import {
  EncashmentStatus,
  getEncashmentEligibility,
  type EarnedLeaveSettings,
  type LeaveEncashment,
} from '@tornotron/echno-core/leave/types';
import {
  encashmentDaysError,
  findEarnedLeaveBalance,
  formatAccrualRate,
  formatDayFigure,
  formatPeriod,
  hasPendingEncashment,
} from '@/features/leave/lib/earned-leave';
import { EncashmentStatusBadge } from './encashment-status-badge';

const ACCRUAL_PAGE_SIZE = 12;
const REQUEST_PAGE_SIZE = 5;

interface EarnedLeavePanelProps {
  employeeId: number;
  mode: 'self' | 'hr';
}

export function EarnedLeavePanel({ employeeId, mode }: EarnedLeavePanelProps) {
  const { data: settings, isLoading } = useEarnedLeaveSettings(!!employeeId);
  const { data: balances } = useEmployeeBalances(employeeId);

  if (!employeeId || isLoading || !settings?.leavePolicyId) return null;

  const balance = findEarnedLeaveBalance(balances, settings.leavePolicyId);
  const available = balance?.availableBalance ?? 0;
  const drawable = balance?.bookableBalance ?? available;
  const policyName = settings.leavePolicyName || 'Earned Leave';

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-semibold">{policyName}</CardTitle>
        <CardDescription className="text-xs">
          {settings.accrualEnabled
            ? `Accrues ${formatAccrualRate(settings.accrualDays, settings.accrualPerDaysWorked)}.`
            : 'Accrues by the policy’s own rule.'}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <EncashableState settings={settings} available={available} />
        <AccrualMonths employeeId={employeeId} />
        <Encashments
          employeeId={employeeId}
          settings={settings}
          available={available}
          drawable={drawable}
          mode={mode}
        />
      </CardContent>
    </Card>
  );
}

export function EncashableState({
  settings,
  available,
}: {
  settings: EarnedLeaveSettings;
  available: number;
}) {
  const reached = available >= settings.encashmentThreshold;
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <div className="rounded-lg border p-3">
        <p className="text-muted-foreground text-xs">Available balance</p>
        <p className="text-2xl font-bold">{formatDayFigure(available)} days</p>
      </div>
      <div className="rounded-lg border p-3">
        <p className="text-muted-foreground text-xs">Encashment</p>
        {settings.encashmentEnabled ? (
          <p className="text-sm">
            {reached
              ? 'The balance has reached the threshold of '
              : 'The balance must reach '}
            <span className="font-semibold">
              {formatDayFigure(settings.encashmentThreshold)} days
            </span>
            {reached
              ? ', so some of it can be encashed.'
              : ` before any of it can be encashed (${formatDayFigure(settings.encashmentThreshold - available)} more).`}
          </p>
        ) : (
          <p className="text-sm">
            Your organization does not allow encashment.
          </p>
        )}
      </div>
    </div>
  );
}

function AccrualMonths({ employeeId }: { employeeId: number }) {
  const [page, setPage] = useState(1);
  const { data, isLoading } = useEarnedLeaveAccruals(
    employeeId,
    page - 1,
    ACCRUAL_PAGE_SIZE
  );
  const months = data?.content ?? [];

  return (
    <section className="space-y-2">
      <h3 className="text-sm font-medium">Months accrued by days worked</h3>
      {isLoading ? (
        <Loader2 className="text-muted-foreground h-5 w-5 animate-spin" />
      ) : months.length === 0 ? (
        <p className="text-muted-foreground text-sm">No months accrued yet.</p>
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Month</TableHead>
                <TableHead className="text-right">Days worked</TableHead>
                <TableHead>Rate</TableHead>
                <TableHead className="text-right">Credited</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {months.map((m) => (
                <TableRow key={m.id}>
                  <TableCell>
                    {formatPeriod(m.periodYear, m.periodMonth)}
                  </TableCell>
                  <TableCell className="text-right">
                    {formatDayFigure(m.daysWorked)}
                  </TableCell>
                  <TableCell className="text-muted-foreground text-xs">
                    {formatAccrualRate(m.accrualDays, m.accrualPerDaysWorked)}
                  </TableCell>
                  <TableCell className="text-right font-medium">
                    {formatDayFigure(m.daysCredited)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {(data?.totalPages ?? 0) > 1 && (
            <Pagination
              currentPage={page}
              totalPages={data?.totalPages ?? 1}
              onPageChange={setPage}
            />
          )}
        </>
      )}
    </section>
  );
}

function Encashments({
  employeeId,
  settings,
  available,
  drawable,
  mode,
}: {
  employeeId: number;
  settings: EarnedLeaveSettings;
  available: number;
  drawable: number;
  mode: 'self' | 'hr';
}) {
  const [page, setPage] = useState(1);
  const { data } = useEmployeeEncashments(
    employeeId,
    page - 1,
    REQUEST_PAGE_SIZE
  );
  const requests = data?.content ?? [];
  // The first page is newest first, so a pending request sits on it.
  const { data: firstPage } = useEmployeeEncashments(
    employeeId,
    0,
    REQUEST_PAGE_SIZE
  );
  const pending = hasPendingEncashment(firstPage?.content);

  return (
    <section className="space-y-4">
      {mode === 'self' && (
        <EncashmentRequestForm
          employeeId={employeeId}
          settings={settings}
          available={available}
          drawable={drawable}
          hasPending={pending}
        />
      )}
      <div className="space-y-2">
        <h3 className="text-sm font-medium">Encashment requests</h3>
        {requests.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            No encashment requests.
          </p>
        ) : (
          <>
            <EncashmentTable requests={requests} canCancel={mode === 'self'} />
            {(data?.totalPages ?? 0) > 1 && (
              <Pagination
                currentPage={page}
                totalPages={data?.totalPages ?? 1}
                onPageChange={setPage}
              />
            )}
          </>
        )}
      </div>
    </section>
  );
}

export function EncashmentRequestForm({
  employeeId,
  settings,
  available,
  drawable,
  hasPending,
}: {
  employeeId: number;
  settings: EarnedLeaveSettings;
  available: number;
  drawable: number;
  hasPending: boolean;
}) {
  const request = useRequestEncashment();
  const [days, setDays] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | undefined>();

  const eligibility = getEncashmentEligibility(
    settings,
    available,
    hasPending,
    drawable
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const problem = encashmentDaysError(days, eligibility.maxDays);
    if (problem) {
      setError(problem);
      return;
    }
    request.mutate(
      { employeeId, days: Number(days), note: note.trim() || undefined },
      {
        onSuccess: () => {
          toast.success('Encashment requested', {
            description: 'HR will review your request.',
          });
          setDays('');
          setNote('');
        },
        onError: (err) =>
          toast.error(getErrorTitle(err, 'Could not request encashment'), {
            description: getErrorMessage(err),
          }),
      }
    );
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="space-y-3 rounded-lg border p-4"
    >
      <h3 className="text-sm font-medium">Ask to encash Earned Leave</h3>
      {!eligibility.eligible && (
        <Alert>
          <Info className="h-4 w-4" />
          <AlertDescription>{eligibility.reason}</AlertDescription>
        </Alert>
      )}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[10rem_1fr]">
        <div className="space-y-1">
          <Label htmlFor="encash-days" className="text-xs">
            Days
          </Label>
          <Input
            id="encash-days"
            type="number"
            step="0.5"
            min="0.5"
            max={eligibility.maxDays || undefined}
            value={days}
            onChange={(e) => {
              setDays(e.target.value);
              setError(undefined);
            }}
            disabled={!eligibility.eligible}
          />
          {eligibility.eligible && (
            <p className="text-muted-foreground text-xs">
              Up to {formatDayFigure(eligibility.maxDays)} days
            </p>
          )}
        </div>
        <div className="space-y-1">
          <Label htmlFor="encash-note" className="text-xs">
            Note for HR (optional)
          </Label>
          <Textarea
            id="encash-note"
            rows={2}
            maxLength={500}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            disabled={!eligibility.eligible}
          />
        </div>
      </div>
      {error && <p className="text-destructive text-sm">{error}</p>}
      <div className="flex justify-end">
        <Button
          type="submit"
          disabled={!eligibility.eligible || request.isPending}
        >
          {request.isPending && (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          )}
          Request encashment
        </Button>
      </div>
    </form>
  );
}

function EncashmentTable({
  requests,
  canCancel,
}: {
  requests: LeaveEncashment[];
  canCancel: boolean;
}) {
  const cancel = useCancelEncashment();

  const handleCancel = (id: string) =>
    cancel.mutate(
      { id },
      {
        onSuccess: () => toast.success('Encashment request cancelled'),
        onError: (err) =>
          toast.error(getErrorTitle(err, 'Could not cancel the request'), {
            description: getErrorMessage(err),
          }),
      }
    );

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Requested</TableHead>
          <TableHead className="text-right">Days</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Note</TableHead>
          {canCancel && <TableHead />}
        </TableRow>
      </TableHeader>
      <TableBody>
        {requests.map((r) => (
          <TableRow key={r.id}>
            <TableCell>
              {r.requestedAt ? format(r.requestedAt, 'dd MMM yyyy') : ''}
            </TableCell>
            <TableCell className="text-right">
              {formatDayFigure(r.days)}
            </TableCell>
            <TableCell>
              <EncashmentStatusBadge status={r.status} />
            </TableCell>
            <TableCell className="text-muted-foreground max-w-64 text-xs">
              {r.decisionNote || r.note}
            </TableCell>
            {canCancel && (
              <TableCell className="text-right">
                {r.status === EncashmentStatus.PENDING && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleCancel(r.id)}
                    disabled={cancel.isPending}
                  >
                    Cancel
                  </Button>
                )}
              </TableCell>
            )}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
