'use client';

/**
 * The live inspection page: recording what was found at each check point.
 *
 * An inspection carries its own check items, and those items are both the
 * checklist and the record of the visit. There is no separate submission to
 * save into, so this edits the items in place and persists them through the
 * inspection's own update endpoint, which replaces the whole set.
 *
 * Completing is gated on the checklist, here and on the server. Every check
 * point needs an outcome; one that could not be carried out is marked not done
 * with a remark saying why, and the submission then goes through with that
 * remark on the record. A passed or failed check point marked photo-required
 * also needs at least one photo. The button stays disabled while the gate would
 * refuse, and if the server refuses anyway (a stale screen, another editor) its
 * 422 body names the items and they are highlighted from that.
 *
 * Photos are added and removed on their own calls, not through the full save,
 * so the screen patches the photos of that one check point from the response
 * and keeps every other unsaved answer as it is.
 */

import { useMemo, useState } from 'react';
import { format } from 'date-fns';
import {
  AlertCircle,
  Camera,
  ChevronDown,
  Loader2,
  Save,
  Send,
  X,
} from 'lucide-react';
import {
  checklistProgress,
  getErrorMessage,
  getErrorTitle,
  isMissingRequiredPhoto,
  readChecklistIncomplete,
  readRequiredPhotosMissing,
  type UnansweredCheckItem,
} from '@tornotron/echno-core';
import { useEmployeeLookup } from '@tornotron/echno-core/employee/hooks';
import { useProjects } from '@tornotron/echno-core/project/hooks';
import { PageHeader } from '@/components/common';
import { Alert, AlertDescription, AlertTitle } from '@/components/shadcn/alert';
import { Badge } from '@/components/shadcn/badge';
import { Button } from '@/components/shadcn/button';
import { Card } from '@/components/shadcn/card';
import { Input } from '@/components/shadcn/input';
import { Label } from '@/components/shadcn/label';
import { Progress } from '@/components/shadcn/progress';
import { Separator } from '@/components/shadcn/separator';
import { SpatialBreadcrumb } from '@/components/shared/spatial-breadcrumb';
import { Skeleton } from '@/components/shadcn/skeleton';
import { Textarea } from '@/components/shadcn/textarea';
import { ToggleGroup, ToggleGroupItem } from '@/components/shadcn/toggle-group';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/shadcn/tooltip';
import { cn } from '@/lib/utils/index';
import { toast } from '@/lib/styles/toast-styles';
import {
  useCheckItemPhotos,
  useInspectionById,
  useUpdateInspection,
} from '@/hooks/inspection';
import {
  CheckItemStatus,
  InspectionStatus,
  checkItemStatusLabels,
  compliancePercentage,
  resultFromCompliance,
  type Inspection,
  type InspectionCheckItemRequest,
  type UpdateInspectionRequest,
} from '@/types/inspection';
import { CreateNcrDialog } from './create-ncr-dialog';
import {
  InspectionResultBadge,
  InspectionStatusBadge,
  InspectionTypeBadge,
} from './inspection-badges';

/** Once an inspection has been concluded its record is history, not a form. */
const CLOSED_STATUSES = new Set<InspectionStatus>([
  InspectionStatus.COMPLETED,
  InspectionStatus.PASSED,
  InspectionStatus.PASSED_WITH_REMARKS,
  InspectionStatus.FAILED,
  InspectionStatus.CANCELLED,
]);

/** Check points with no category of their own still need a heading to sit under. */
const UNGROUPED = 'Other checks';

export function InspectionRuntime({ inspectionId }: { inspectionId: string }) {
  const { data: inspection, isLoading } = useInspectionById(inspectionId);

  if (isLoading) return <RuntimeSkeleton />;

  if (!inspection) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="size-4" />
        <AlertTitle>Inspection not found</AlertTitle>
        <AlertDescription>
          It may have been deleted, or you may not have access to it.
        </AlertDescription>
      </Alert>
    );
  }

  // Keyed on the inspection. A new server copy re-seeds the form from inside
  // (see RunSheet), except the copies this screen made itself by adding or
  // removing a photo, which must not throw away answers not yet saved.
  return <RunSheet key={inspection.id} inspection={inspection} />;
}

// ---------------------------------------------------------------------------
// The form
// ---------------------------------------------------------------------------

/**
 * One check point being filled in. It is the request shape the update endpoint
 * wants, plus the stored row id so React keys, validation messages and the
 * photo calls have something stable to hang on, and the display URL of each
 * photo, which is never sent back.
 */
interface RunItem extends InspectionCheckItemRequest {
  key: string;
  /** The stored check point id, which the photo endpoints address. */
  itemId?: string;
  photoUrls: (string | null)[];
}

function toRunItems(inspection: Inspection): RunItem[] {
  return inspection.checkItems.map((item, index) => ({
    key: item.id || `item-${index}`,
    itemId: item.id || undefined,
    category: item.category,
    checkPoint: item.checkPoint,
    specification: item.specification,
    status: item.status,
    remarks: item.remarks,
    photosRequired: item.photosRequired,
    photos: item.photos ?? [],
    photoUrls: item.photoUrls ?? [],
    measurement: item.measurement,
    expectedValue: item.expectedValue,
    // PUT replaces every check point, so whatever the run sheet does not edit
    // still has to go back or the save erases it.
    acceptanceCriterion: item.acceptanceCriterion,
    tolerance: item.tolerance,
    bimElementGuid: item.bimElementGuid,
    spatialNodeId: item.spatialNodeId ?? null,
    priority: item.priority,
  }));
}

/** The request row for one check point: everything but the screen's own fields. */
function toRequestItem({
  key: _key,
  itemId: _itemId,
  photoUrls: _photoUrls,
  ...item
}: RunItem): InspectionCheckItemRequest {
  return item;
}

/** What the server stamps on every write, so the screen can tell its own from others'. */
function stampOf(inspection: Inspection): string {
  return `${inspection.version ?? ''}|${inspection.updatedAt ?? ''}`;
}

type RunErrors = Record<string, string>;

/**
 * A check point is answerable in one pass, so the only things that can be
 * wrong are leaving it unanswered, failing it without saying why, marking it
 * not done without saying why, or passing or failing one that requires a photo
 * without adding one. A failure with no remark gives whoever picks up the NCR
 * nothing to act on; a not-done with no remark is refused by the server
 * outright, since the remark is what makes it an answer; and a required photo
 * that is missing is refused by the server too.
 */
function validate(items: RunItem[]): RunErrors {
  const errors: RunErrors = {};

  for (const item of items) {
    if (item.status === CheckItemStatus.PENDING) {
      errors[item.key] = 'Record an outcome for this check point.';
    } else if (
      item.status === CheckItemStatus.FAILED &&
      !item.remarks?.trim()
    ) {
      errors[item.key] = 'Say what was wrong before failing this check point.';
    } else if (
      item.status === CheckItemStatus.NOT_DONE &&
      !item.remarks?.trim()
    ) {
      errors[item.key] = 'Say why this check point was not carried out.';
    } else if (isMissingRequiredPhoto(item)) {
      errors[item.key] = 'Add a photo of this check point before completing.';
    }
  }

  return errors;
}

/** How many items the disabled button's tooltip names before it counts the rest. */
const NAMED_IN_TOOLTIP = 6;

/**
 * The lines the tooltip on a disabled Complete button shows: what is still
 * missing, by category and check point, so the inspector does not have to
 * scroll for it.
 */
function missingLines(items: RunItem[], errors: RunErrors): string[] {
  const lines: string[] = [];
  for (const item of items) {
    const error = errors[item.key];
    if (!error) continue;
    const reason =
      item.status === CheckItemStatus.PENDING
        ? 'no outcome'
        : item.status === CheckItemStatus.NOT_DONE
          ? 'not done, remark missing'
          : item.status === CheckItemStatus.FAILED && !item.remarks?.trim()
            ? 'failed, remark missing'
            : 'photo required';
    lines.push(
      `${item.category?.trim() || UNGROUPED} / ${item.checkPoint}: ${reason}`
    );
  }
  return lines;
}

/**
 * A refusal from the server's gate, whichever rule it was: the sentence it
 * wrote, the check points it named, and what to say on each row.
 */
interface Refusal {
  message: string;
  items: UnansweredCheckItem[];
  rowError: string;
}

/** Reads either 422 the submission can get back, or undefined for any other error. */
function readRefusal(error: unknown): Refusal | undefined {
  const unanswered = readChecklistIncomplete(error);
  if (unanswered)
    return {
      message: unanswered.message,
      items: unanswered.unansweredItems,
      rowError: 'The server has no outcome for this check point.',
    };
  const photos = readRequiredPhotosMissing(error);
  if (photos)
    return {
      message: photos.message,
      items: photos.missingPhotoItems,
      rowError: 'The server has no photo for this check point.',
    };
  return undefined;
}

/**
 * Turns the server's refusal into row errors. An item is matched by the stored
 * id when the server could report one, else by position; the row is then
 * highlighted exactly as a local validation failure would be.
 */
function errorsFromRefusal(refusal: Refusal, items: RunItem[]): RunErrors {
  const errors: RunErrors = {};
  for (const named of refusal.items) {
    const byId = named.id
      ? items.find((item) => item.key === named.id)
      : undefined;
    const item = byId ?? items[named.index];
    if (item) errors[item.key] = refusal.rowError;
  }
  return errors;
}

function RunSheet({ inspection }: { inspection: Inspection }) {
  const { data: projects = [] } = useProjects();
  const { data: employees = [] } = useEmployeeLookup();
  const updateInspection = useUpdateInspection();
  const photoCalls = useCheckItemPhotos();

  const [items, setItems] = useState<RunItem[]>(() => toRunItems(inspection));
  const [errors, setErrors] = useState<RunErrors>({});
  const [showErrors, setShowErrors] = useState(false);
  const [refusal, setRefusal] = useState<Refusal | undefined>();
  // The version every write from this screen carries, so a copy someone else
  // saved in between is refused with 409 rather than overwritten.
  const [version, setVersion] = useState(inspection.version);
  const [photoBusy, setPhotoBusy] = useState<string | undefined>();

  // A new server copy re-seeds the form (a save, or someone else's change),
  // except one this screen just made with a photo call: that response was
  // already applied to the one check point it touched, and re-seeding would
  // discard every answer not yet saved. Adjusted during render, as React
  // recommends for state derived from a changed prop.
  const stamp = stampOf(inspection);
  const [seededFrom, setSeededFrom] = useState(stamp);
  const [ownStamp, setOwnStamp] = useState<string | undefined>();
  if (stamp !== seededFrom) {
    setSeededFrom(stamp);
    if (stamp !== ownStamp) {
      setItems(toRunItems(inspection));
      setVersion(inspection.version);
      setErrors({});
      setRefusal(undefined);
    }
  }

  const readOnly = CLOSED_STATUSES.has(inspection.status);

  const tally = useMemo(() => {
    const counted = {
      passed: 0,
      failed: 0,
      notApplicable: 0,
      notDone: 0,
      pending: 0,
    };

    for (const item of items) {
      switch (item.status) {
        case CheckItemStatus.PASSED: {
          counted.passed += 1;
          break;
        }
        case CheckItemStatus.FAILED: {
          counted.failed += 1;
          break;
        }
        case CheckItemStatus.NOT_APPLICABLE: {
          counted.notApplicable += 1;
          break;
        }
        case CheckItemStatus.NOT_DONE: {
          counted.notDone += 1;
          break;
        }
        default: {
          counted.pending += 1;
        }
      }
    }

    return counted;
  }, [items]);

  // What the server's gate would say about the checklist as it stands, judged
  // the same way it judges it, plus the two remark rules. Computed live so the
  // Complete button can stay disabled, with its reasons, until the record is
  // ready.
  const gate = useMemo(() => validate(items), [items]);
  const progress = checklistProgress(items);
  const missing = useMemo(() => missingLines(items, gate), [items, gate]);

  // Scored from the answers in hand rather than the stored counts, which only
  // catch up on the next save.
  const percentage = compliancePercentage({
    totalCheckPoints: items.length,
    passedCheckPoints: tally.passed,
    failedCheckPoints: tally.failed,
  });

  const answered = progress.answered;

  const groups = useMemo(() => {
    const byCategory = new Map<string, RunItem[]>();

    for (const item of items) {
      const category = item.category?.trim() || UNGROUPED;
      const bucket = byCategory.get(category);
      if (bucket) bucket.push(item);
      else byCategory.set(category, [item]);
    }

    return [...byCategory.entries()];
  }, [items]);

  const project = projects.find((row) => row.id === inspection.projectId);
  const inspector = employees.find((row) => row.id === inspection.inspectorId);

  const patchItem = (key: string, next: Partial<RunItem>) => {
    setItems((previous) => {
      const updated = previous.map((item) =>
        item.key === key ? { ...item, ...next } : item
      );
      // Re-validate live once the inspector has seen errors, so fixes clear.
      if (showErrors) setErrors(validate(updated));
      return updated;
    });
    // Any edit supersedes what the server said about the previous payload.
    setRefusal(undefined);
  };

  /** Takes the photos of one check point from a photo call's response. */
  const applyPhotoResponse = (key: string, stored: Inspection) => {
    const row = stored.checkItems.find((item) => item.id === key);
    setOwnStamp(stampOf(stored));
    setVersion(stored.version);
    if (row)
      patchItem(key, {
        photos: row.photos ?? [],
        photoUrls: row.photoUrls ?? [],
      });
  };

  const addPhotos = async (item: RunItem, files: File[]) => {
    if (!item.itemId || files.length === 0) return;
    setPhotoBusy(item.key);
    try {
      const result = await photoCalls.add(
        inspection.id,
        item.itemId,
        files,
        version
      );
      if (result.inspection) applyPhotoResponse(item.key, result.inspection);
      for (const problem of result.errors) {
        toast.error(`Could not add ${problem.filename}`, {
          description: problem.message,
        });
      }
    } catch (error) {
      toast.error(getErrorTitle(error, 'Could not add the photo'), {
        description: getErrorMessage(error),
      });
    } finally {
      setPhotoBusy(undefined);
    }
  };

  const removePhoto = async (item: RunItem, photo: string) => {
    if (!item.itemId) return;
    setPhotoBusy(item.key);
    try {
      const stored = await photoCalls.remove(
        inspection.id,
        item.itemId,
        photo,
        version
      );
      applyPhotoResponse(item.key, stored);
    } catch (error) {
      toast.error(getErrorTitle(error, 'Could not remove the photo'), {
        description: getErrorMessage(error),
      });
    } finally {
      setPhotoBusy(undefined);
    }
  };

  // A critical defect fails the inspection whatever the score says. Severity is
  // free text on the backend, so it is matched case-insensitively.
  const criticalDefects = inspection.defects.filter(
    (defect) => defect.severity?.trim().toLowerCase() === 'critical'
  ).length;

  const save = (status: InspectionStatus, conclude: boolean) => {
    if (!inspection.scheduledDate) return;

    const request: UpdateInspectionRequest = {
      title: inspection.title,
      type: inspection.type,
      status,
      result: conclude
        ? resultFromCompliance(percentage, criticalDefects)
        : inspection.result,
      projectId: inspection.projectId,
      spatialNodeId: inspection.spatialNodeId ?? null,
      location: inspection.location,
      areaInspected: inspection.areaInspected,
      drawingReference: inspection.drawingReference,
      scheduledDate: inspection.scheduledDate,
      scheduledTime: inspection.scheduledTime,
      actualStartTime: inspection.actualStartTime,
      actualEndTime: inspection.actualEndTime,
      duration: inspection.duration,
      // The endpoint insists on an inspector. An AI-generated compliance
      // arrives without one, and the backend represents that as 0, so the same
      // placeholder goes back rather than inventing an employee.
      inspectorId: inspection.inspectorId ?? 0,
      contractorId: inspection.contractorId,
      clientRepresentative: inspection.clientRepresentative,
      attendees: inspection.attendees,
      weatherConditions: inspection.weatherConditions,
      temperature: inspection.temperature,
      checkItems: items.map((item) => toRequestItem(item)),
      // PUT replaces the whole inspection, so the defect rows are threaded
      // back through untouched; they are recorded elsewhere, not here.
      defects: inspection.defects.map((defect) => ({
        category: defect.category,
        description: defect.description,
        severity: defect.severity,
        location: defect.location,
        spatialNodeId: defect.spatialNodeId ?? null,
        photos: defect.photos,
        correctiveAction: defect.correctiveAction,
        responsibleParty: defect.responsibleParty,
        targetDate: defect.targetDate,
        status: defect.status,
        resolvedDate: defect.resolvedDate,
      })),
      version,
    };

    updateInspection.mutate(
      { id: inspection.id, req: request },
      {
        onSuccess: () => {
          toast.success(conclude ? 'Inspection completed' : 'Progress saved');
        },
        onError: (error) => {
          // The server judged the checklist and found it short: point at the
          // rows it named rather than only toasting the sentence.
          const refused = readRefusal(error);
          if (refused) {
            setRefusal(refused);
            setErrors(errorsFromRefusal(refused, items));
            setShowErrors(true);
          }
          toast.error(getErrorTitle(error, 'Could not save the inspection'), {
            description: getErrorMessage(error),
          });
        },
      }
    );
  };

  const handleSaveProgress = () => {
    // Saving part-way through is what moves a scheduled inspection into
    // progress; a later save should not drag it backwards.
    save(
      inspection.status === InspectionStatus.SCHEDULED
        ? InspectionStatus.IN_PROGRESS
        : inspection.status,
      false
    );
  };

  const handleComplete = () => {
    const found = validate(items);
    setErrors(found);
    setShowErrors(true);

    if (Object.keys(found).length > 0) return;

    save(InspectionStatus.COMPLETED, true);
  };

  const errorCount = Object.keys(errors).length;
  const canSave = Boolean(inspection.scheduledDate);
  const canComplete = canSave && missing.length === 0;

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title={inspection.title}
        description={inspection.inspectionNumber}
        badge={<InspectionTypeBadge type={inspection.type} />}
        actions={
          readOnly ? undefined : (
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                disabled={!canSave || updateInspection.isPending}
                onClick={handleSaveProgress}
              >
                <Save className="size-4" />
                Save progress
              </Button>
              <CompleteButton
                disabled={!canComplete || updateInspection.isPending}
                missing={missing}
                onClick={handleComplete}
              />
            </div>
          )
        }
      />

      <Card className="gap-0 p-0">
        <dl className="grid grid-cols-2 gap-x-6 gap-y-4 p-5 sm:grid-cols-4">
          <Meta label="Project">{project?.projectName ?? 'Not assigned'}</Meta>
          <Meta label="Inspector">{inspector?.name ?? 'Not assigned'}</Meta>
          <Meta label="Scheduled">
            {inspection.scheduledDate
              ? format(new Date(inspection.scheduledDate), 'dd MMM yyyy')
              : 'Not scheduled'}
          </Meta>
          <Meta label="Location">
            <SpatialBreadcrumb
              path={inspection.spatialPath}
              fallback={inspection.location ?? 'Not specified'}
            />
            {(inspection.spatialPath?.length ?? 0) > 0 &&
              inspection.location && (
                <span className="text-muted-foreground block text-xs">
                  {inspection.location}
                </span>
              )}
          </Meta>
        </dl>
        <Separator />
        <div className="flex flex-wrap items-center gap-3 px-5 py-3">
          <InspectionStatusBadge status={inspection.status} />
          <InspectionResultBadge result={inspection.result} />
          {items.length > 0 && (
            <span className="text-muted-foreground ml-auto text-sm tabular-nums">
              Compliance{' '}
              <span className="text-foreground font-semibold">
                {percentage}%
              </span>{' '}
              ({tally.passed} pass / {tally.failed} fail
              {tally.notApplicable > 0 && ` / ${tally.notApplicable} N/A`}
              {tally.notDone > 0 && ` / ${tally.notDone} not done`})
            </span>
          )}
        </div>
      </Card>

      {items.length > 0 && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium">Progress</span>
            <span
              className="text-muted-foreground tabular-nums"
              data-testid="checklist-progress"
            >
              {answered} of {items.length} answered
              {tally.pending > 0 && `, ${tally.pending} to go`}
            </span>
          </div>
          <Progress
            value={
              items.length === 0
                ? 0
                : Math.round((answered / items.length) * 100)
            }
          />
        </div>
      )}

      {!canSave && (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>This inspection has no scheduled date</AlertTitle>
          <AlertDescription>
            Set one from the edit page before recording results, since the
            inspection cannot be saved without it.
          </AlertDescription>
        </Alert>
      )}

      {refusal && (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>The server would not complete this inspection</AlertTitle>
          <AlertDescription>
            <p>{refusal.message}</p>
            <ul className="mt-1 list-disc pl-4">
              {refusal.items.map((item) => (
                <li key={`${item.index}-${item.id ?? ''}`}>
                  {item.category || UNGROUPED} / {item.checkPoint}
                </li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      {!refusal && showErrors && errorCount > 0 && (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>
            {errorCount}{' '}
            {errorCount === 1 ? 'check point needs' : 'check points need'}{' '}
            attention
          </AlertTitle>
          <AlertDescription>
            Fix the highlighted items below, then complete the inspection again.
          </AlertDescription>
        </Alert>
      )}

      {readOnly && (
        <Alert>
          <AlertCircle className="size-4" />
          <AlertTitle>This inspection is closed</AlertTitle>
          <AlertDescription>
            Its check points are read-only. Raise an NCR to record follow-up
            work.
          </AlertDescription>
        </Alert>
      )}

      {items.length === 0 ? (
        <Alert>
          <AlertCircle className="size-4" />
          <AlertTitle>No check points yet</AlertTitle>
          <AlertDescription>
            Add them from the edit page, then come back to record the outcome of
            each one.
          </AlertDescription>
        </Alert>
      ) : (
        <div className="space-y-4">
          {groups.map(([category, groupItems]) => (
            <CheckGroup
              key={category}
              category={category}
              items={groupItems}
              errors={showErrors ? errors : {}}
              disabled={readOnly}
              inspectionId={inspection.id}
              onPatch={patchItem}
              photoBusy={photoBusy}
              onAddPhotos={addPhotos}
              onRemovePhoto={removePhoto}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Groups and rows
// ---------------------------------------------------------------------------

interface PhotoHandlers {
  /** The key of the check point whose photo call is in flight, if any. */
  photoBusy?: string;
  onAddPhotos: (item: RunItem, files: File[]) => void;
  onRemovePhoto: (item: RunItem, photo: string) => void;
}

interface CheckGroupProps extends PhotoHandlers {
  category: string;
  items: RunItem[];
  errors: RunErrors;
  disabled: boolean;
  inspectionId: string;
  onPatch: (key: string, next: Partial<RunItem>) => void;
}

function CheckGroup({
  category,
  items,
  errors,
  disabled,
  inspectionId,
  onPatch,
  ...photoHandlers
}: CheckGroupProps) {
  const [open, setOpen] = useState(true);

  const errorCount = items.filter((item) => errors[item.key]).length;

  // A collapsed group hides its rows entirely, so a flagged check point inside
  // one would make "fix the highlighted items below" point at nothing.
  //
  // Adjusted during render rather than in an effect: React re-runs this
  // component before committing, so the group is already open on the paint that
  // first shows the errors. Reopening on the transition leaves the toggle
  // honest, so the inspector can collapse it again once they have seen what is
  // wrong.
  const [lastErrorCount, setLastErrorCount] = useState(errorCount);
  if (errorCount !== lastErrorCount) {
    setLastErrorCount(errorCount);
    if (errorCount > 0) setOpen(true);
  }

  const answered = items.filter(
    (item) => item.status !== CheckItemStatus.PENDING
  ).length;

  return (
    <Card className="gap-0 p-0">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((previous) => !previous)}
        className="hover:bg-muted/50 flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition-colors"
      >
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold">{category}</h3>
          <p className="text-muted-foreground text-xs tabular-nums">
            {answered} of {items.length} recorded
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {errorCount > 0 && (
            <Badge variant="destructive">
              {errorCount} {errorCount === 1 ? 'issue' : 'issues'}
            </Badge>
          )}
          <ChevronDown
            className={cn(
              'text-muted-foreground size-4 transition-transform',
              open && 'rotate-180'
            )}
          />
        </div>
      </button>

      {open && (
        <>
          <Separator />
          <div className="divide-border divide-y">
            {items.map((item) => (
              <CheckRow
                key={item.key}
                item={item}
                error={errors[item.key]}
                disabled={disabled}
                inspectionId={inspectionId}
                onPatch={onPatch}
                {...photoHandlers}
              />
            ))}
          </div>
        </>
      )}
    </Card>
  );
}

interface CheckRowProps extends PhotoHandlers {
  item: RunItem;
  error?: string;
  disabled: boolean;
  inspectionId: string;
  onPatch: (key: string, next: Partial<RunItem>) => void;
}

function CheckRow({
  item,
  error,
  disabled,
  inspectionId,
  onPatch,
  photoBusy,
  onAddPhotos,
  onRemovePhoto,
}: CheckRowProps) {
  const failed = item.status === CheckItemStatus.FAILED;
  const notDone = item.status === CheckItemStatus.NOT_DONE;
  const remarkRequired = failed || notDone;
  const photoMissing = isMissingRequiredPhoto(item);

  return (
    <div className={cn('space-y-3 px-5 py-4', error && 'bg-destructive/5')}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <p className="text-sm font-medium">{item.checkPoint}</p>
          {item.specification && (
            <p className="text-muted-foreground text-xs">
              {item.specification}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-1.5">
            {item.priority && <Badge variant="outline">{item.priority}</Badge>}
            {item.photosRequired && (
              <Badge variant={photoMissing ? 'destructive' : 'secondary'}>
                <Camera className="size-3" />
                Photo required
              </Badge>
            )}
          </div>
        </div>

        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          value={item.status}
          disabled={disabled}
          // Radix reports an empty string when the pressed option is toggled
          // off; an outcome is cleared by choosing another one, not by
          // un-pressing, so that case is ignored.
          onValueChange={(value) =>
            value && onPatch(item.key, { status: value as CheckItemStatus })
          }
        >
          {OUTCOMES.map((status) => (
            <ToggleGroupItem
              key={status}
              value={status}
              aria-label={checkItemStatusLabels[status]}
            >
              {checkItemStatusLabels[status]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>

      {/* A check point only carries a measurement when it was specified with an
          expected value, so the field appears only where one is meaningful. */}
      {item.expectedValue && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor={`measurement-${item.key}`} className="text-xs">
              Measured
            </Label>
            <Input
              id={`measurement-${item.key}`}
              value={item.measurement ?? ''}
              disabled={disabled}
              placeholder={item.expectedValue}
              onChange={(event) =>
                onPatch(item.key, { measurement: event.target.value })
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Expected</Label>
            <p className="text-muted-foreground pt-2 text-sm">
              {item.expectedValue}
            </p>
          </div>
        </div>
      )}

      <div className="space-y-1.5">
        <Label htmlFor={`remarks-${item.key}`} className="text-xs">
          Remarks{remarkRequired && ' (required)'}
        </Label>
        <Textarea
          id={`remarks-${item.key}`}
          rows={2}
          value={item.remarks ?? ''}
          disabled={disabled}
          aria-required={remarkRequired}
          placeholder={
            failed
              ? 'What was wrong, and where'
              : notDone
                ? 'Why this check could not be carried out, and what happens next'
                : 'Anything worth noting'
          }
          onChange={(event) =>
            onPatch(item.key, { remarks: event.target.value })
          }
        />
      </div>

      <CheckPhotos
        item={item}
        disabled={disabled}
        busy={photoBusy === item.key}
        anyBusy={photoBusy !== undefined}
        missing={photoMissing}
        onAdd={(files) => onAddPhotos(item, files)}
        onRemove={(photo) => onRemovePhoto(item, photo)}
      />

      {error && <p className="text-destructive text-xs">{error}</p>}

      {/* Offered the moment an item is failed: the point of failure is when the
          inspector has the context and the camera in hand. */}
      {failed && !disabled && (
        <CreateNcrDialog
          inspectionId={inspectionId}
          trigger={
            <Button variant="outline" size="sm" className="text-destructive">
              Raise NCR for this check point
            </Button>
          }
        />
      )}
    </div>
  );
}

interface CheckPhotosProps {
  item: RunItem;
  disabled: boolean;
  busy: boolean;
  anyBusy: boolean;
  missing: boolean;
  onAdd: (files: File[]) => void;
  onRemove: (photo: string) => void;
}

/**
 * The photos on one check point: a thumbnail per stored photo, a picker that
 * opens the camera or the gallery on a phone, and a remove button on each
 * thumbnail while the inspection is open.
 */
function CheckPhotos({
  item,
  disabled,
  busy,
  anyBusy,
  missing,
  onAdd,
  onRemove,
}: CheckPhotosProps) {
  const photos = item.photos ?? [];
  const inputId = `photos-${item.key}`;
  if (disabled && photos.length === 0) return null;

  return (
    <div className="space-y-2" data-testid={`check-photos-${item.key}`}>
      {photos.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {photos.map((photo, index) => {
            const url = item.photoUrls[index];
            return (
              <div
                key={photo}
                className="relative size-20 overflow-hidden rounded-lg border"
              >
                {url ? (
                  <a href={url} target="_blank" rel="noreferrer">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={url}
                      alt={`Photo ${index + 1} of ${item.checkPoint}`}
                      className="size-full object-cover"
                    />
                  </a>
                ) : (
                  <div className="text-muted-foreground flex size-full items-center justify-center p-1 text-center text-xs">
                    Photo {index + 1}
                  </div>
                )}
                {!disabled && (
                  <button
                    type="button"
                    aria-label={`Remove photo ${index + 1}`}
                    disabled={anyBusy}
                    onClick={() => onRemove(photo)}
                    className="bg-background/90 hover:bg-background absolute top-1 right-1 rounded-full border p-0.5 disabled:opacity-50"
                  >
                    <X className="size-3" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {!disabled && (
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            asChild
            disabled={anyBusy || !item.itemId}
          >
            <label htmlFor={inputId} className="cursor-pointer">
              {busy ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Camera className="size-4" />
              )}
              {busy ? 'Uploading' : 'Add photo'}
              <input
                id={inputId}
                type="file"
                accept="image/*"
                multiple
                className="sr-only"
                aria-label={`Add photo to ${item.checkPoint}`}
                disabled={anyBusy || !item.itemId}
                onChange={(event) => {
                  const files = [...(event.target.files ?? [])];
                  event.target.value = '';
                  onAdd(files);
                }}
              />
            </label>
          </Button>
          {missing && (
            <span className="text-destructive text-xs">
              A photo is required before this inspection can be completed.
            </span>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * The outcomes an inspector picks from; PENDING is the unanswered state. Not
 * done is last because it is the exception: the check could not be carried out,
 * and the remark it requires is what the approver reads in place of a result.
 */
const OUTCOMES: CheckItemStatus[] = [
  CheckItemStatus.PASSED,
  CheckItemStatus.FAILED,
  CheckItemStatus.NOT_APPLICABLE,
  CheckItemStatus.NOT_DONE,
];

interface CompleteButtonProps {
  disabled: boolean;
  missing: string[];
  onClick: () => void;
}

/**
 * The Complete button, with the reasons it is disabled in a tooltip. A disabled
 * button gets no pointer events, so the tooltip hangs off a focusable wrapper.
 */
function CompleteButton({ disabled, missing, onClick }: CompleteButtonProps) {
  const button = (
    <Button disabled={disabled} onClick={onClick}>
      <Send className="size-4" />
      Complete inspection
    </Button>
  );

  if (missing.length === 0) return button;

  const named = missing.slice(0, NAMED_IN_TOOLTIP);
  const rest = missing.length - named.length;

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <span
            tabIndex={0}
            className="inline-flex"
            data-testid="complete-gate"
          >
            {button}
          </span>
        </TooltipTrigger>
        <TooltipContent side="bottom" align="end" className="max-w-xs">
          <p className="font-medium">
            {missing.length === 1
              ? '1 check point is holding this up'
              : `${missing.length} check points are holding this up`}
          </p>
          <ul className="mt-1 list-disc pl-4">
            {named.map((line) => (
              <li key={line}>{line}</li>
            ))}
            {rest > 0 && <li>and {rest} more</li>}
          </ul>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

function Meta({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0">
      <dt className="text-muted-foreground text-xs font-medium">{label}</dt>
      <dd className="truncate text-sm font-medium">{children}</dd>
    </div>
  );
}

function RuntimeSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-10 w-72" />
      <Skeleton className="h-28 w-full" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}
