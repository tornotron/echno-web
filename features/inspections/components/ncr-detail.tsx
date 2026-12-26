'use client';

/**
 * The NCR detail body, shared verbatim by the triage sheet and the full route,
 * so the two surfaces can never drift apart.
 */

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { differenceInCalendarDays, format } from 'date-fns';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Flag,
  FolderKanban,
  RotateCcw,
  ShieldCheck,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import { useEmployeeLookup } from '@tornotron/echno-core/employee/hooks';
import { Badge } from '@/components/shadcn/badge';
import { Button } from '@/components/shadcn/button';
import { Card } from '@/components/shadcn/card';
import { Input } from '@/components/shadcn/input';
import { Label } from '@/components/shadcn/label';
import { Separator } from '@/components/shadcn/separator';
import { Skeleton } from '@/components/shadcn/skeleton';
import { Textarea } from '@/components/shadcn/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/shadcn/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/shadcn/select';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/shadcn/tabs';
import {
  useAssignNcr,
  useCloseNcr,
  useCompleteCorrectiveAction,
  useInspectionById,
  useNcrById,
  useReinspectionsByNcr,
  useRejectNcr,
  useReopenNcr,
  useVerifyNcr,
} from '@/hooks/inspection';
import { employeeFilterHref } from '@/hooks/use-employee-filter';
import { employeeReferenceLabel } from '@/lib/utils/user-reference';
import { routes } from '@/nav';
import {
  type Ncr,
  type NcrAction,
  NcrStatus,
  type Reinspection,
  availableNcrActions,
  ncrActionLabels,
  ncrTypeLabels,
  passedReinspections,
} from '@/types/inspection';
import { NcrSeverityBadge, NcrStatusBadge } from './inspection-badges';
import { InspectionEventTimeline } from './inspection-event-timeline';
import { ReinspectionSection } from './reinspection-section';
import { ShowInModelLink } from '@/components/shared/show-in-model-link';
import { SpatialBreadcrumb } from '@/components/shared/spatial-breadcrumb';
import {
  DetailField,
  DetailFieldGrid,
  DetailSummary,
} from '@/components/shared/detail-summary';
import { StatTile, StatTileGrid } from '@/components/shared/stat-tiles';
import { GatedLink } from '@/components/common/can';
import { INSPECTION_READ_ACCESS } from '@/nav/access/roles';

export function NcrDetail({ ncrId }: { ncrId: string }) {
  const { data: ncr, isLoading } = useNcrById(ncrId);
  // The NCR names its inspection and project itself; the inspection is still
  // fetched for the matching defect row and the spatial reference.
  const { data: inspection } = useInspectionById(ncr?.inspectionId ?? '');
  const employeeName = useEmployeeNames();
  const { data: attempts = [] } = useReinspectionsByNcr(ncr?.id ?? '');

  if (isLoading) return <DetailSkeleton />;

  if (!ncr) {
    return (
      <p className="text-muted-foreground py-8 text-center text-sm">
        This NCR could not be found.
      </p>
    );
  }

  const defect = inspection?.defects.find((row) => row.id === ncr.defectId);
  const engineerName =
    ncr.siteEngineerId == null
      ? 'Unassigned'
      : (employeeName(ncr.siteEngineerId) ??
        employeeReferenceLabel(ncr.siteEngineerId));
  const targetLabel = ncr.targetDate
    ? format(new Date(ncr.targetDate), 'dd MMM yyyy')
    : undefined;
  const raisedLabel = ncr.createdAt
    ? format(new Date(ncr.createdAt), 'dd MMM yyyy')
    : undefined;
  // Once the work is accepted the target date no longer counts down.
  const daysLeft =
    ncr.targetDate &&
    ncr.status !== NcrStatus.VERIFIED &&
    ncr.status !== NcrStatus.CLOSED
      ? differenceInCalendarDays(new Date(ncr.targetDate), new Date())
      : undefined;

  return (
    <Tabs defaultValue="details" className="space-y-4">
      <TabsList>
        <TabsTrigger value="details">Details</TabsTrigger>
        <TabsTrigger value="history">History</TabsTrigger>
      </TabsList>

      <TabsContent value="details" className="space-y-6">
        {/* ── Facts ───────────────────────────────────────────────────────── */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <NcrStatusBadge status={ncr.status} />
            <NcrSeverityBadge severity={ncr.severity} />
            <Badge variant="outline">{ncrTypeLabels[ncr.type]}</Badge>
            <span className="text-muted-foreground text-xs">
              {ncr.ncrNumber}
            </span>
          </div>

          {ncr.description && (
            <p className="text-sm leading-relaxed">{ncr.description}</p>
          )}
        </div>

        <DetailSummary
          title="NCR details"
          data-testid="ncr-details"
          facts={[
            { label: 'Engineer', value: engineerName },
            { label: 'Target', value: targetLabel },
            { label: 'Raised', value: raisedLabel },
          ]}
        >
          <DetailFieldGrid className="lg:grid-cols-2">
            <DetailField label="Site engineer">
              {ncr.siteEngineerId == null ? (
                'Unassigned'
              ) : (
                /*
                Straight to this engineer's own register rather than to their
                profile: the question a name on an NCR raises is what else is
                sitting with that person, and `GET /ncrs/web` answers it with
                `siteEngineerId`, so the list stays server-filtered and paged.
              */
                <Link
                  href={employeeFilterHref(
                    routes.inspections.ncr.href,
                    ncr.siteEngineerId,
                    'site-engineer'
                  )}
                  className="hover:underline"
                >
                  {employeeName(ncr.siteEngineerId) ??
                    employeeReferenceLabel(ncr.siteEngineerId)}
                </Link>
              )}
            </DetailField>
            <DetailField label="Target date">
              {ncr.targetDate
                ? format(new Date(ncr.targetDate), 'dd MMM yyyy')
                : '—'}
            </DetailField>
            {/*
            A link now. echno-backend#626 gave `GET /ncrs/web` a `raisedById`
            filter and echno-core reaches it from v3.5.0, so the register
            narrows on the server. It could not be done in the browser: the
            endpoint is paged, so filtering the fetched page would hide every
            match outside it while still reading as an answer.

            An employee id, like `siteEngineerId` above. The backend writes the
            column from `currentEmployeeId()`, which resolves the session user
            through `findByUserIdAndOrganizationId`, so it is not a user id even
            though it records who acted.
          */}
            <DetailField label="Raised by">
              {ncr.raisedById == null ? (
                '—'
              ) : (
                <Link
                  href={employeeFilterHref(
                    routes.inspections.ncr.href,
                    ncr.raisedById,
                    'raiser'
                  )}
                  className="hover:underline"
                >
                  {employeeName(ncr.raisedById) ??
                    employeeReferenceLabel(ncr.raisedById)}
                </Link>
              )}
            </DetailField>
            <DetailField label="Raised">
              {ncr.createdAt
                ? format(new Date(ncr.createdAt), 'dd MMM yyyy')
                : '—'}
            </DetailField>
            <DetailField label="Project" icon={FolderKanban}>
              {ncr.projectId == null ? (
                'The inspection was recorded without a project.'
              ) : (
                <Link
                  href={routes.projects.allProjects.detail(ncr.projectId).href}
                  className="hover:underline"
                >
                  {ncr.projectName ?? `Project #${ncr.projectId}`}
                </Link>
              )}
            </DetailField>
          </DetailFieldGrid>
        </DetailSummary>

        <StatTileGrid className="lg:grid-cols-3 xl:grid-cols-3">
          {daysLeft !== undefined && (
            <StatTile
              label={daysLeft < 0 ? 'Days Overdue' : 'Days to Target'}
              icon={CalendarClock}
              value={Math.abs(daysLeft)}
              tone={daysLeft < 0 ? 'red' : 'amber'}
            />
          )}
          <StatTile
            label="Reinspections"
            icon={RotateCcw}
            value={attempts.length}
            hint={`${passedReinspections(attempts).length} passed`}
          />
        </StatTileGrid>

        {/* ── Workflow ────────────────────────────────────────────────────── */}
        <NcrActions ncr={ncr} />

        {/* ── Reinspections ───────────────────────────────────────────────── */}
        <ReinspectionSection ncr={ncr} />

        <Separator />

        {/* ── Timeline ────────────────────────────────────────────────────── */}
        <section className="space-y-4">
          <h3 className="text-sm font-semibold">Progress</h3>
          <Timeline ncr={ncr} employeeName={employeeName} />
        </section>

        {/* ── Source inspection ───────────────────────────────────────────── */}
        <Card variant="panel" className="p-3">
          <GatedLink
            config={INSPECTION_READ_ACCESS}
            href={routes.inspections.detail(ncr.inspectionId).href}
            className="group flex items-start gap-3"
          >
            <div className="bg-muted grid size-9 shrink-0 place-items-center rounded-lg">
              <ClipboardCheck className="text-muted-foreground size-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-muted-foreground text-xs">
                Raised from inspection
              </p>
              <p className="truncate text-sm font-medium group-hover:underline">
                {ncr.inspectionNumber
                  ? `${ncr.inspectionNumber} · ${ncr.inspectionTitle ?? ''}`
                  : inspection
                    ? `${inspection.inspectionNumber} · ${inspection.title}`
                    : 'Open inspection'}
              </p>
              {defect && (
                <p className="text-muted-foreground truncate text-xs">
                  Defect: {defect.description}
                </p>
              )}
            </div>
            <ArrowRight className="text-muted-foreground mt-1 size-4 shrink-0" />
          </GatedLink>
          {(defect?.spatialNodeId || inspection?.spatialNodeId) && (
            <div className="mt-2 flex flex-wrap items-center gap-3 pl-12">
              <SpatialBreadcrumb
                path={
                  defect?.spatialNodeId
                    ? defect.spatialPath
                    : inspection?.spatialPath
                }
              />
              <ShowInModelLink
                projectId={ncr.projectId ?? inspection?.projectId}
                spatialNodeId={
                  defect?.spatialNodeId ?? inspection?.spatialNodeId
                }
              />
            </div>
          )}
        </Card>
      </TabsContent>

      <TabsContent value="history">
        <InspectionEventTimeline source={{ kind: 'ncr', id: ncr.id }} />
      </TabsContent>
    </Tabs>
  );
}

// ---------------------------------------------------------------------------
// Workflow
// ---------------------------------------------------------------------------

/** The steps that carry free-text remarks; `assign` and `close` do not. */
type RemarksAction = Exclude<NcrAction, 'assign' | 'close'>;

const REMARKS_PROMPTS: Record<RemarksAction, string> = {
  'corrective-action-complete':
    'Describe the correction that was carried out. Optional, but it is what the verifier reads.',
  verify: 'Record what was checked on site. Optional.',
  reject: 'Say why the correction was not accepted, so the rework is targeted.',
  reopen: 'Say what brought this NCR back. Optional.',
};

/**
 * Lifecycle controls.
 *
 * There is no settable status: the backend exposes one endpoint per
 * transition, so the buttons come from `availableNcrActions` and nothing else
 * is offered. Rejecting or reopening sends work back to somebody, so both ask
 * for remarks first rather than firing on a single click.
 */
function NcrActions({ ncr }: { ncr: Ncr }) {
  const assign = useAssignNcr();
  const complete = useCompleteCorrectiveAction();
  const verify = useVerifyNcr();
  const reject = useRejectNcr();
  const reopen = useReopenNcr();
  const close = useCloseNcr();

  const [assignOpen, setAssignOpen] = useState(false);
  const [remarksFor, setRemarksFor] = useState<RemarksAction | undefined>();

  // The verify dialog offers the passed attempts so the acceptance can rest
  // on a recorded re-check. Only passed ones: the backend answers 400 for
  // any other, so nothing else is worth offering.
  const { data: attempts = [] } = useReinspectionsByNcr(ncr.id);
  const passed = passedReinspections(attempts);

  const actions = availableNcrActions(ncr.status);
  if (actions.length === 0) return null;

  const isPending =
    assign.isPending ||
    complete.isPending ||
    verify.isPending ||
    reject.isPending ||
    reopen.isPending ||
    close.isPending;

  const start = (action: NcrAction) => {
    if (action === 'assign') return setAssignOpen(true);
    if (action === 'close') return close.mutate(ncr.id);
    setRemarksFor(action);
  };

  const submitRemarks = (
    action: RemarksAction,
    remarks: string,
    reinspectionId?: string
  ) => {
    const trimmed = remarks.trim();
    const variables = {
      id: ncr.id,
      req: trimmed === '' ? undefined : { remarks: trimmed },
    };
    const done = { onSuccess: () => setRemarksFor(undefined) };

    switch (action) {
      case 'corrective-action-complete': {
        complete.mutate(variables, done);
        break;
      }
      case 'verify': {
        const req =
          trimmed === '' && reinspectionId === undefined
            ? undefined
            : {
                ...(trimmed === '' ? {} : { remarks: trimmed }),
                ...(reinspectionId === undefined ? {} : { reinspectionId }),
              };
        verify.mutate({ id: ncr.id, req }, done);
        break;
      }
      case 'reject': {
        reject.mutate(variables, done);
        break;
      }
      case 'reopen': {
        reopen.mutate(variables, done);
        break;
      }
    }
  };

  return (
    <Card className="gap-3 p-4">
      <h3 className="text-sm font-semibold">Actions</h3>

      <div className="flex flex-wrap gap-2">
        {actions.map((action) => (
          <Button
            key={action}
            size="sm"
            variant={
              action === 'reject' || action === 'reopen' ? 'outline' : 'default'
            }
            disabled={isPending}
            onClick={() => start(action)}
          >
            {ncrActionLabels[action]}
          </Button>
        ))}
      </div>

      {/*
        Keyed on the row's own version so a reassignment made elsewhere is
        picked up by the form's initial state rather than being overwritten.
      */}
      <AssignDialog
        key={ncr.updatedAt ?? ncr.id}
        ncr={ncr}
        open={assignOpen}
        onOpenChange={setAssignOpen}
        isPending={assign.isPending}
        onSubmit={(siteEngineerId, targetDate) =>
          assign.mutate(
            { id: ncr.id, req: { siteEngineerId, targetDate } },
            { onSuccess: () => setAssignOpen(false) }
          )
        }
      />

      <RemarksDialog
        action={remarksFor}
        isPending={isPending}
        passedReinspections={passed}
        onOpenChange={(open) => !open && setRemarksFor(undefined)}
        onSubmit={submitRemarks}
      />
    </Card>
  );
}

const UNASSIGNED = 'UNASSIGNED';

function AssignDialog({
  ncr,
  open,
  onOpenChange,
  isPending,
  onSubmit,
}: {
  ncr: Ncr;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isPending: boolean;
  onSubmit: (siteEngineerId: number, targetDate?: string) => void;
}) {
  const { data: employees = [] } = useEmployeeLookup();
  const [engineer, setEngineer] = useState(
    ncr.siteEngineerId ? String(ncr.siteEngineerId) : UNASSIGNED
  );
  const [targetDate, setTargetDate] = useState(ncr.targetDate ?? '');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Assign NCR</DialogTitle>
          <DialogDescription>
            Assignment is what turns a raised NCR into somebody&apos;s work, so
            the engineer is required.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="ncr-assign-engineer">Site engineer</Label>
            <Select value={engineer} onValueChange={setEngineer}>
              <SelectTrigger id="ncr-assign-engineer" className="w-full">
                <SelectValue placeholder="Select an engineer" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={UNASSIGNED} disabled>
                  Select an engineer
                </SelectItem>
                {employees.map((employee) => (
                  <SelectItem key={employee.id} value={String(employee.id)}>
                    {employee.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ncr-assign-target">Target date</Label>
            <Input
              id="ncr-assign-target"
              type="date"
              value={targetDate}
              onChange={(event) => setTargetDate(event.target.value)}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            disabled={engineer === UNASSIGNED || isPending}
            onClick={() =>
              onSubmit(
                Number(engineer),
                targetDate === '' ? undefined : targetDate
              )
            }
          >
            {isPending ? 'Assigning…' : 'Assign'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const NO_REINSPECTION = 'NONE';

function RemarksDialog({
  action,
  isPending,
  passedReinspections: passed,
  onOpenChange,
  onSubmit,
}: {
  action?: RemarksAction;
  isPending: boolean;
  /** Passed attempts a verification may rest on, latest first. */
  passedReinspections: Reinspection[];
  onOpenChange: (open: boolean) => void;
  onSubmit: (
    action: RemarksAction,
    remarks: string,
    reinspectionId?: string
  ) => void;
}) {
  const [remarks, setRemarks] = useState('');
  // Defaults to the latest pass: that is the re-check the verifier just saw.
  const [reinspection, setReinspection] = useState<string | undefined>();
  const chosen =
    action === 'verify'
      ? (reinspection ?? passed[0]?.id ?? NO_REINSPECTION)
      : NO_REINSPECTION;

  return (
    <Dialog
      open={Boolean(action)}
      onOpenChange={(open) => {
        if (!open) {
          setRemarks('');
          setReinspection(undefined);
        }
        onOpenChange(open);
      }}
    >
      <DialogContent className="sm:max-w-md">
        {action && (
          <>
            <DialogHeader>
              <DialogTitle>{ncrActionLabels[action]}</DialogTitle>
              <DialogDescription>{REMARKS_PROMPTS[action]}</DialogDescription>
            </DialogHeader>

            {action === 'verify' && passed.length > 0 && (
              <div className="space-y-1.5">
                <Label htmlFor="ncr-verify-reinspection">
                  Reinspection this verification rests on
                </Label>
                <Select value={chosen} onValueChange={setReinspection}>
                  <SelectTrigger
                    id="ncr-verify-reinspection"
                    className="w-full"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {passed.map((attempt) => (
                      <SelectItem key={attempt.id} value={attempt.id}>
                        Attempt {attempt.sequence} (passed)
                      </SelectItem>
                    ))}
                    <SelectItem value={NO_REINSPECTION}>
                      None, verify on my own account
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="ncr-remarks">Remarks</Label>
              <Textarea
                id="ncr-remarks"
                rows={4}
                value={remarks}
                onChange={(event) => setRemarks(event.target.value)}
              />
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button
                disabled={isPending}
                onClick={() =>
                  onSubmit(
                    action,
                    remarks,
                    chosen === NO_REINSPECTION ? undefined : chosen
                  )
                }
              >
                {isPending ? 'Saving…' : ncrActionLabels[action]}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

// ---------------------------------------------------------------------------
// Timeline
// ---------------------------------------------------------------------------

interface TimelineStep {
  key: string;
  label: string;
  icon: LucideIcon;
  at: string;
  /** Employee who took the step. Never a user id — see the raiser link above. */
  by?: number;
  /** Role slug the register reads back, so each actor filters on its own step. */
  role?: string;
  remarks?: string;
}

/**
 * Progress read off the NCR's own timestamps.
 *
 * The backend keeps no transition history table, only the moment each
 * lifecycle step was reached, so a step appears here exactly when its
 * timestamp is set. Rejection and reopening leave no timestamp of their own,
 * which is why a rejected NCR shows the work done so far and its remarks
 * rather than a rejection entry.
 */
function Timeline({
  ncr,
  employeeName,
}: {
  ncr: Ncr;
  employeeName: (id?: number) => string | undefined;
}) {
  const steps: TimelineStep[] = [
    {
      key: 'raised',
      label: 'Raised',
      icon: Flag,
      at: ncr.createdAt ?? '',
      by: ncr.raisedById,
      role: 'raiser',
    },
    {
      key: 'corrected',
      label: 'Corrective action completed',
      icon: Wrench,
      at: ncr.correctiveActionCompletedAt ?? '',
      remarks: ncr.correctiveActionRemarks,
    },
    {
      key: 'verified',
      label: 'Verified',
      icon: ShieldCheck,
      at: ncr.verifiedAt ?? '',
      // `verifiedById` was on the DTO all along and this step never read it, so
      // the one actor the timeline left anonymous was the one who accepted the
      // work. It is a distinct person from whoever closed the report.
      by: ncr.verifiedById,
      role: 'verifier',
      remarks: ncr.verificationRemarks,
    },
    {
      key: 'closed',
      label: 'Closed',
      icon: CheckCircle2,
      at: ncr.closedAt ?? '',
      by: ncr.closedById,
      role: 'closer',
    },
  ].filter((step) => step.at !== '');

  // Remarks can outlive the step that produced them: rejecting clears the
  // corrective-action timestamp but keeps the text, and it is the text the
  // engineer needs. Show whatever the timeline could not place.
  const orphaned: string[] = [];
  if (!ncr.correctiveActionCompletedAt && ncr.correctiveActionRemarks) {
    orphaned.push(ncr.correctiveActionRemarks);
  }
  if (!ncr.verifiedAt && ncr.verificationRemarks) {
    orphaned.push(ncr.verificationRemarks);
  }

  if (steps.length === 0 && orphaned.length === 0) {
    return (
      <p className="text-muted-foreground text-xs">
        Nothing recorded against this NCR yet.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {orphaned.map((text, index) => (
        <div key={index} className="bg-muted/50 rounded-lg p-3">
          <p className="text-muted-foreground text-xs font-medium">Remarks</p>
          <p className="text-sm">{text}</p>
        </div>
      ))}

      <ol className="space-y-4">
        {steps.map((step) => (
          <li key={step.key} className="flex gap-3">
            <div className="flex flex-col items-center">
              <div className="bg-muted grid size-7 shrink-0 place-items-center rounded-full">
                <step.icon className="text-muted-foreground size-3.5" />
              </div>
              <div className="bg-border mt-1 w-px flex-1" />
            </div>

            <div className="min-w-0 flex-1 space-y-1 pb-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="text-sm font-medium">{step.label}</span>
                <span className="text-muted-foreground text-xs">
                  {format(new Date(step.at), 'dd MMM yyyy, HH:mm')}
                </span>
              </div>

              {step.by != null && (
                <p className="text-muted-foreground text-xs">
                  {step.role ? (
                    <Link
                      href={employeeFilterHref(
                        routes.inspections.ncr.href,
                        step.by,
                        step.role
                      )}
                      className="hover:underline"
                    >
                      {employeeName(step.by) ?? employeeReferenceLabel(step.by)}
                    </Link>
                  ) : (
                    employeeName(step.by)
                  )}
                </p>
              )}

              {step.remarks && (
                <p className="text-sm leading-relaxed">{step.remarks}</p>
              )}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

// ---------------------------------------------------------------------------

/**
 * Resolves an employee id to a display name.
 *
 * The NCR stores ids only. The lookup projection is used rather than the full
 * employee list because it is readable by any tenant member, and the people
 * working NCRs will usually not hold the management role the full list needs.
 */
function useEmployeeNames() {
  const { data: employees = [] } = useEmployeeLookup();

  const byId = useMemo(
    () => new Map(employees.map((employee) => [employee.id, employee.name])),
    [employees]
  );

  return (id?: number): string | undefined => {
    if (id == null) return undefined;
    // Falls back to the bare id so somebody outside the readable directory
    // still reads as a person rather than as nobody.
    return byId.get(id) ?? `#${id}`;
  };
}

function DetailSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-6 w-40" />
      <Skeleton className="h-20 w-full" />
      <Skeleton className="h-32 w-full" />
    </div>
  );
}
