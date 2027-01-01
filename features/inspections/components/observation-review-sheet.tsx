'use client';

import { useMemo, useReducer, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { ArrowRight, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import { ApiError } from '@/lib/api/api-client';
import { AttachmentType } from '@tornotron/echno-core/attachment/types';
import {
  CheckItemStatus,
  DefectSeverity,
  ObservationDecision,
  ObservationOutcomeKind,
  ObservationReviewStatus,
  RegionOrigin,
  RejectReason,
  defectSeverityLabels,
  hasObservationChanges,
  isObservationPending,
  isRegionActive,
  observationOutcomeKindLabels,
  rejectReasonLabels,
} from '@tornotron/echno-core/inspection/types';
import type {
  Observation,
  ObservationOutcomeRequest,
  ObservationReviewChanges,
  ReviewObservationRequest,
} from '@tornotron/echno-core/inspection/types';
import { observationService } from '@tornotron/echno-core/observation/services';
import { userFacingErrorMessage } from '@/lib/utils/api-utils';
import {
  observationKeys,
  useInspectionById,
  useObservationEvidence,
  useReviewObservation,
} from '@/hooks/inspection';
import { Button } from '@/components/shadcn/button';
import { Input } from '@/components/shadcn/input';
import { Label } from '@/components/shadcn/label';
import { RadioGroup, RadioGroupItem } from '@/components/shadcn/radio-group';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/shadcn/select';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/shadcn/sheet';
import { Textarea } from '@/components/shadcn/textarea';
import { SpatialBreadcrumb } from '@/components/shared/spatial-breadcrumb';
import { SpatialLocationPicker } from '@/components/shared/spatial-location-picker';
import { routes } from '@/nav';
import {
  ObservationConfidence,
  ObservationOutcomeBadge,
  ObservationSourceBadge,
  ObservationStatusBadge,
} from './observation-badges';
import {
  ObservationEvidenceStrip,
  ObservationEvidenceViewer,
  regionImages,
  regionsOf,
} from './observation-evidence';
import { RegionEditor } from './region-editor';
import type { EditableImage } from './region-editor';
import {
  buildRegionOps,
  draftsFromRegions,
  draftsReducer,
  leavesNoRegion,
} from '../lib/region-edits';
import { GatedLink } from '@/components/common/can';
import { NCR_READ_ACCESS, INSPECTION_READ_ACCESS } from '@/nav/access/roles';

/** What the backend says when a second decision lands on the same row. */
export const ALREADY_DECIDED_MESSAGE =
  'This observation has already been decided. Reopen it to see the decision.';

const NONE = 'NONE';

const checkItemStatusLabel: Partial<Record<CheckItemStatus, string>> = {
  [CheckItemStatus.PASSED]: 'Passed',
  [CheckItemStatus.FAILED]: 'Failed',
  [CheckItemStatus.NOT_APPLICABLE]: 'Not applicable',
};

interface ObservationReviewSheetProps {
  observation: Observation | null;
  onOpenChange: (open: boolean) => void;
}

/**
 * Where the decided observation's record lives, for the link shown after
 * the decision. A check item and a defect live on their inspection; an NCR
 * and an inspection have pages of their own.
 */
export function outcomeHref(observation: Observation): string | undefined {
  const { outcomeKind, outcomeRef, inspectionId } = observation;
  switch (outcomeKind) {
    case ObservationOutcomeKind.CHECK_ITEM:
    case ObservationOutcomeKind.DEFECT: {
      return inspectionId
        ? routes.inspections.detail(inspectionId).href
        : undefined;
    }
    case ObservationOutcomeKind.NCR: {
      return outcomeRef
        ? routes.inspections.ncr.detail(outcomeRef).href
        : undefined;
    }
    case ObservationOutcomeKind.INSPECTION: {
      return outcomeRef
        ? routes.inspections.detail(outcomeRef).href
        : undefined;
    }
    default: {
      return undefined;
    }
  }
}

/**
 * One side of a recorded change. The `regions` entry holds region ids, which
 * mean nothing to a reader, so it shows as a count.
 */
export function formatChangeValue(field: string, value: unknown): string {
  if (value == null) return '(empty)';
  if (field === 'regions' && Array.isArray(value)) {
    return `${value.length} region${value.length === 1 ? '' : 's'}`;
  }
  return String(value);
}

/** Before → after for each field the reviewer touched, ready to show. */
export function pendingDiff(
  observation: Observation,
  changes: ObservationReviewChanges
): { field: string; before: string; after: string }[] {
  const rows: { field: string; before: string; after: string }[] = [];
  const push = (field: string, before: unknown, after: unknown) => {
    if (after === undefined) return;
    const b = before == null ? '' : String(before);
    const a = after == null ? '' : String(after);
    if (a !== b) rows.push({ field, before: b, after: a });
  };
  push('title', observation.title, changes.title);
  push('description', observation.description, changes.description);
  push('category', observation.category, changes.category);
  push('severity', observation.suggestedSeverity, changes.severity);
  push('spatialNodeId', observation.spatialNodeId, changes.spatialNodeId);
  return rows;
}

export function ObservationReviewSheet({
  observation,
  onOpenChange,
}: ObservationReviewSheetProps) {
  return (
    <Sheet open={!!observation} onOpenChange={onOpenChange}>
      {observation && (
        // Keyed on the row so the form state starts fresh for each
        // observation opened, without an effect resetting it.
        <ReviewSheetBody
          key={observation.id}
          observation={observation}
          onOpenChange={onOpenChange}
        />
      )}
    </Sheet>
  );
}

function ReviewSheetBody({
  observation,
  onOpenChange,
}: {
  observation: Observation;
  onOpenChange: (open: boolean) => void;
}) {
  const review = useReviewObservation();
  const queryClient = useQueryClient();
  const [decision, setDecision] = useState<ObservationDecision>(
    ObservationDecision.ACCEPT
  );
  const [note, setNote] = useState('');
  const [edits, setEdits] = useState<ObservationReviewChanges>({});
  const [outcomeKind, setOutcomeKind] = useState<string>(() =>
    observation.outcomeKind === ObservationOutcomeKind.INSPECTION &&
    observation.outcomeRef
      ? ObservationOutcomeKind.INSPECTION
      : NONE
  );
  const [checkItemId, setCheckItemId] = useState<string>('');
  const [checkItemStatus, setCheckItemStatus] = useState<CheckItemStatus>(
    CheckItemStatus.FAILED
  );
  const [defectDescription, setDefectDescription] = useState(
    () => observation.description ?? observation.title
  );
  const [defectAction, setDefectAction] = useState('');
  const [decided, setDecided] = useState<Observation | null>(null);
  const [conflict, setConflict] = useState(false);
  const [rejectReason, setRejectReason] = useState<RejectReason | undefined>();
  const regions = useMemo(() => regionsOf(observation), [observation]);
  const [drafts, dispatchDraft] = useReducer(
    draftsReducer,
    regions,
    draftsFromRegions
  );
  const { data: evidence } = useObservationEvidence(observation.id);

  // The inspection an outcome can land on: the observation's own, or for a
  // compliance suggestion the inspection it proposed.
  const targetInspectionId =
    observation.inspectionId ??
    (observation.outcomeKind === ObservationOutcomeKind.INSPECTION
      ? observation.outcomeRef
      : undefined);
  const { data: inspection } = useInspectionById(targetInspectionId ?? '');

  const shown = decided ?? observation;
  const diff = useMemo(
    () => pendingDiff(observation, edits),
    [observation, edits]
  );

  const pending = isObservationPending(shown) && !conflict;
  const isReject = decision === ObservationDecision.REJECT;
  const isModify = decision === ObservationDecision.MODIFY;
  const noteMissing = isReject && note.trim() === '';
  const hasProducerRegions = regions.some(
    (region) =>
      isRegionActive(region) && region.origin === RegionOrigin.PRODUCER
  );
  const reasonMissing = isReject && hasProducerRegions && !rejectReason;
  const regionOps = useMemo(
    () => buildRegionOps(regions, drafts),
    [regions, drafts]
  );
  const regionRefusal = isModify && leavesNoRegion(regions, drafts);
  // The images the editor can draw on: those a region already points at
  // first, then any other evidence image, where a missed object can be added.
  const editorImages = useMemo<EditableImage[]>(() => {
    const all = evidence ?? [];
    const first = regionImages(regions, all);
    const rest = all.filter(
      (item) =>
        item.fileType === AttachmentType.image &&
        !first.some((image) => image.id === item.id)
    );
    return [...first, ...rest].map((item) => ({
      id: item.id,
      url: item.file,
      name: item.fileName,
    }));
  }, [evidence, regions]);
  // Only fields that still differ from the proposal count as changes: an
  // edit restored to its original value is not one.
  const changes = useMemo<ObservationReviewChanges>(() => {
    const out: ObservationReviewChanges = {};
    for (const row of diff) {
      switch (row.field) {
        case 'title': {
          out.title = edits.title;
          break;
        }
        case 'description': {
          out.description = edits.description;
          break;
        }
        case 'category': {
          out.category = edits.category;
          break;
        }
        case 'severity': {
          out.severity = edits.severity;
          break;
        }
        case 'spatialNodeId': {
          out.spatialNodeId = edits.spatialNodeId;
          break;
        }
        default: {
          break;
        }
      }
    }
    if (regionOps.length > 0) out.regions = regionOps;
    return out;
  }, [diff, edits, regionOps]);
  const changesMissing = isModify && !hasObservationChanges(changes);
  const outcomeIncomplete =
    !isReject &&
    ((outcomeKind === ObservationOutcomeKind.CHECK_ITEM && !checkItemId) ||
      (outcomeKind === ObservationOutcomeKind.DEFECT &&
        (!defectDescription.trim() || !defectAction.trim())));
  const canSubmit =
    pending &&
    !noteMissing &&
    !reasonMissing &&
    !regionRefusal &&
    !changesMissing &&
    !outcomeIncomplete &&
    !review.isPending;

  const buildOutcome = (): ObservationOutcomeRequest | undefined => {
    switch (outcomeKind) {
      case ObservationOutcomeKind.CHECK_ITEM: {
        return {
          kind: ObservationOutcomeKind.CHECK_ITEM,
          checkItemId,
          status: checkItemStatus,
        };
      }
      case ObservationOutcomeKind.DEFECT: {
        return {
          kind: ObservationOutcomeKind.DEFECT,
          defect: {
            description: defectDescription.trim(),
            correctiveAction: defectAction.trim(),
            severity: edits.severity ?? shown.suggestedSeverity,
            category: edits.category ?? shown.category,
            location: shown.locationNote,
            spatialNodeId: edits.spatialNodeId ?? shown.spatialNodeId ?? null,
          },
        };
      }
      case ObservationOutcomeKind.INSPECTION: {
        return shown.outcomeRef
          ? {
              kind: ObservationOutcomeKind.INSPECTION,
              inspectionId: shown.outcomeRef,
            }
          : { kind: ObservationOutcomeKind.NONE };
      }
      default: {
        return { kind: ObservationOutcomeKind.NONE };
      }
    }
  };

  const submit = async () => {
    const req: ReviewObservationRequest = { decision };
    if (note.trim()) req.note = note.trim();
    if (isModify) req.changes = changes;
    if (isReject && rejectReason) req.rejectReason = rejectReason;
    if (!isReject) req.outcome = buildOutcome();
    try {
      const result = await review.mutateAsync({ id: shown.id, req });
      setDecided(result);
      toast.success(
        decision === ObservationDecision.REJECT
          ? 'Observation rejected'
          : decision === ObservationDecision.MODIFY
            ? 'Observation accepted with changes'
            : 'Observation accepted'
      );
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        // The conflict flag hides the form, so the stale row cannot be
        // submitted again from this sheet.
        setConflict(true);
        toast.error(ALREADY_DECIDED_MESSAGE);
        // Show the decision that got there first rather than the stale row,
        // and put it in the cache so a reopened sheet starts from it.
        try {
          const fresh = await observationService.getById(shown.id);
          setDecided(fresh);
          queryClient.setQueryData(observationKeys.detail(fresh.id), fresh);
        } catch {
          // The alert already says what happened; the row stays as loaded.
        }
        // The mutation failed, so core's own invalidation never ran: the
        // queue would keep listing the row as pending until staleTime.
        void queryClient.invalidateQueries({
          queryKey: observationKeys.lists(),
        });
        return;
      }
      toast.error(
        userFacingErrorMessage(error, 'The decision could not be saved.')
      );
    }
  };

  const href = outcomeHref(shown);
  const checkItems = inspection?.checkItems ?? [];
  const canCreateDefect = !!targetInspectionId;

  return (
    <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
      <SheetHeader>
        <SheetTitle className="pr-6">{shown.title}</SheetTitle>
        <SheetDescription asChild>
          <div className="flex flex-wrap items-center gap-2">
            <ObservationSourceBadge observation={shown} />
            <ObservationConfidence confidence={shown.confidence} />
            <ObservationStatusBadge status={shown.reviewStatus} />
            <ObservationOutcomeBadge kind={shown.outcomeKind} />
          </div>
        </SheetDescription>
      </SheetHeader>

      <div className="space-y-5 px-4 pb-6">
        <section className="space-y-2 text-sm">
          {shown.description && (
            <p className="whitespace-pre-line">{shown.description}</p>
          )}
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
            <dt className="text-muted-foreground">Where</dt>
            <dd>
              <SpatialBreadcrumb
                path={shown.spatialPath}
                fallback={shown.locationNote ?? 'Not given'}
              />
            </dd>
            {shown.category && (
              <>
                <dt className="text-muted-foreground">Category</dt>
                <dd>{shown.category}</dd>
              </>
            )}
            {shown.suggestedSeverity && (
              <>
                <dt className="text-muted-foreground">Suggested severity</dt>
                <dd>{defectSeverityLabels[shown.suggestedSeverity]}</dd>
              </>
            )}
            {shown.observedAt && (
              <>
                <dt className="text-muted-foreground">Observed</dt>
                <dd>
                  {format(new Date(shown.observedAt), 'dd MMM yyyy HH:mm')}
                </dd>
              </>
            )}
            {shown.missionRef && (
              <>
                <dt className="text-muted-foreground">Mission</dt>
                <dd>{shown.missionRef}</dd>
              </>
            )}
          </dl>
          {!(pending && isModify) && (
            <ObservationEvidenceViewer observation={shown} />
          )}
          <ObservationEvidenceStrip observation={shown} />
        </section>

        {conflict && (
          <p
            role="alert"
            className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-100"
          >
            {ALREADY_DECIDED_MESSAGE}
          </p>
        )}

        {pending ? (
          <section className="space-y-4 border-t pt-4">
            <div className="space-y-2">
              <Label>Decision</Label>
              <RadioGroup
                value={decision}
                onValueChange={(value) =>
                  setDecision(value as ObservationDecision)
                }
                className="flex flex-wrap gap-4"
              >
                {(
                  [
                    [ObservationDecision.ACCEPT, 'Accept'],
                    [ObservationDecision.MODIFY, 'Modify'],
                    [ObservationDecision.REJECT, 'Reject'],
                  ] as const
                ).map(([value, label]) => (
                  <div key={value} className="flex items-center gap-2">
                    <RadioGroupItem value={value} id={`decision-${value}`} />
                    <Label htmlFor={`decision-${value}`}>{label}</Label>
                  </div>
                ))}
              </RadioGroup>
            </div>

            {isModify && (
              <div className="space-y-3 rounded-lg border p-3">
                {editorImages.length > 0 && (
                  <RegionEditor
                    original={regions}
                    drafts={drafts}
                    dispatch={dispatchDraft}
                    images={editorImages}
                  />
                )}
                <div className="space-y-1">
                  <Label htmlFor="edit-title">Title</Label>
                  <Input
                    id="edit-title"
                    value={edits.title ?? shown.title}
                    onChange={(e) =>
                      setEdits({ ...edits, title: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="edit-description">Description</Label>
                  <Textarea
                    id="edit-description"
                    value={edits.description ?? shown.description ?? ''}
                    onChange={(e) =>
                      setEdits({ ...edits, description: e.target.value })
                    }
                  />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label htmlFor="edit-category">Category</Label>
                    <Input
                      id="edit-category"
                      value={edits.category ?? shown.category ?? ''}
                      onChange={(e) =>
                        setEdits({ ...edits, category: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="edit-severity">Severity</Label>
                    <Select
                      value={edits.severity ?? shown.suggestedSeverity ?? ''}
                      onValueChange={(value) =>
                        setEdits({
                          ...edits,
                          severity: value as DefectSeverity,
                        })
                      }
                    >
                      <SelectTrigger id="edit-severity" className="w-full">
                        <SelectValue placeholder="Severity" />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.values(DefectSeverity).map((value) => (
                          <SelectItem key={value} value={value}>
                            {defectSeverityLabels[value]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <SpatialLocationPicker
                  projectId={shown.projectId}
                  value={edits.spatialNodeId ?? shown.spatialNodeId}
                  onChange={(nodeId) => {
                    // A review can move the node but not clear it (core's
                    // ObservationReviewChanges): clearing the picker drops
                    // the edit, so the request omits the field and the
                    // picker shows the node that will stay.
                    if (nodeId === undefined) {
                      const { spatialNodeId: _dropped, ...rest } = edits;
                      void _dropped;
                      setEdits(rest);
                      return;
                    }
                    setEdits({ ...edits, spatialNodeId: nodeId });
                  }}
                />
                {diff.length > 0 || regionOps.length > 0 ? (
                  <ul className="space-y-1 text-xs" data-testid="review-diff">
                    {diff.map((row) => (
                      <li
                        key={row.field}
                        className="flex flex-wrap items-center gap-1"
                      >
                        <span className="font-medium">{row.field}</span>
                        <span className="text-muted-foreground line-through">
                          {row.before || '(empty)'}
                        </span>
                        <ArrowRight className="h-3 w-3" />
                        <span>{row.after || '(empty)'}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-muted-foreground text-xs">
                    Change at least one field or region to modify.
                  </p>
                )}
              </div>
            )}

            {!isReject && (
              <div className="space-y-3">
                <div className="space-y-1">
                  <Label htmlFor="outcome-kind">Outcome</Label>
                  <Select value={outcomeKind} onValueChange={setOutcomeKind}>
                    <SelectTrigger id="outcome-kind" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NONE}>
                        {
                          observationOutcomeKindLabels[
                            ObservationOutcomeKind.NONE
                          ]
                        }
                      </SelectItem>
                      {checkItems.length > 0 && (
                        <SelectItem value={ObservationOutcomeKind.CHECK_ITEM}>
                          Mark a check item
                        </SelectItem>
                      )}
                      {canCreateDefect && (
                        <SelectItem value={ObservationOutcomeKind.DEFECT}>
                          Create a defect
                        </SelectItem>
                      )}
                      {shown.outcomeKind ===
                        ObservationOutcomeKind.INSPECTION &&
                        shown.outcomeRef && (
                          <SelectItem value={ObservationOutcomeKind.INSPECTION}>
                            Confirm the suggested inspection
                          </SelectItem>
                        )}
                    </SelectContent>
                  </Select>
                </div>
                {outcomeKind === ObservationOutcomeKind.CHECK_ITEM && (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label htmlFor="outcome-item">Check item</Label>
                      <Select
                        value={checkItemId}
                        onValueChange={setCheckItemId}
                      >
                        <SelectTrigger id="outcome-item" className="w-full">
                          <SelectValue placeholder="Choose an item" />
                        </SelectTrigger>
                        <SelectContent>
                          {checkItems.map((item) => (
                            <SelectItem key={item.id} value={item.id}>
                              {item.checkPoint}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="outcome-status">Result</Label>
                      <Select
                        value={checkItemStatus}
                        onValueChange={(value) =>
                          setCheckItemStatus(value as CheckItemStatus)
                        }
                      >
                        <SelectTrigger id="outcome-status" className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {[
                            CheckItemStatus.PASSED,
                            CheckItemStatus.FAILED,
                            CheckItemStatus.NOT_APPLICABLE,
                          ].map((value) => (
                            <SelectItem key={value} value={value}>
                              {checkItemStatusLabel[value]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                )}
                {outcomeKind === ObservationOutcomeKind.DEFECT && (
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <Label htmlFor="defect-description">
                        Defect description
                      </Label>
                      <Textarea
                        id="defect-description"
                        value={defectDescription}
                        onChange={(e) => setDefectDescription(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="defect-action">Corrective action</Label>
                      <Textarea
                        id="defect-action"
                        value={defectAction}
                        onChange={(e) => setDefectAction(e.target.value)}
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {isReject && (
              <div className="space-y-1">
                <Label htmlFor="reject-reason">
                  Reason{hasProducerRegions ? ' (required)' : ''}
                </Label>
                <Select
                  value={rejectReason ?? ''}
                  onValueChange={(value) =>
                    setRejectReason(value as RejectReason)
                  }
                >
                  <SelectTrigger id="reject-reason" className="w-full">
                    <SelectValue placeholder="Why the finding is wrong" />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.values(RejectReason).map((value) => (
                      <SelectItem key={value} value={value}>
                        {rejectReasonLabels[value]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {reasonMissing && (
                  <p className="text-destructive text-xs">
                    A model&apos;s finding needs a reason when it is rejected.
                    Only a false positive is used to retrain the model.
                  </p>
                )}
              </div>
            )}

            <div className="space-y-1">
              <Label htmlFor="review-note">
                Note{isReject ? ' (required)' : ''}
              </Label>
              <Textarea
                id="review-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={
                  isReject
                    ? 'Why this is not a finding'
                    : 'Anything worth recording'
                }
              />
              {noteMissing && (
                <p className="text-destructive text-xs">
                  A rejection needs a note saying why.
                </p>
              )}
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Close
              </Button>
              <Button
                onClick={submit}
                disabled={!canSubmit}
                variant={isReject ? 'destructive' : 'default'}
              >
                {isReject
                  ? 'Reject'
                  : isModify
                    ? 'Accept with changes'
                    : 'Accept'}
              </Button>
            </div>
          </section>
        ) : (
          <section className="space-y-3 border-t pt-4 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-muted-foreground">Decision</span>
              <ObservationStatusBadge status={shown.reviewStatus} />
              {shown.reviewedAt && (
                <span className="text-muted-foreground text-xs">
                  {format(new Date(shown.reviewedAt), 'dd MMM yyyy HH:mm')}
                </span>
              )}
            </div>
            {shown.reviewNote && (
              <p className="whitespace-pre-line">{shown.reviewNote}</p>
            )}
            {shown.reviewChanges.length > 0 && (
              <ul className="space-y-1 text-xs" data-testid="review-changes">
                {shown.reviewChanges.map((change) => (
                  <li
                    key={change.field}
                    className="flex flex-wrap items-center gap-1"
                  >
                    <span className="font-medium">{change.field}</span>
                    <span className="text-muted-foreground line-through">
                      {formatChangeValue(change.field, change.before)}
                    </span>
                    <ArrowRight className="h-3 w-3" />
                    <span>{formatChangeValue(change.field, change.after)}</span>
                  </li>
                ))}
              </ul>
            )}
            {shown.reviewStatus !== ObservationReviewStatus.REJECTED &&
              shown.outcomeKind !== ObservationOutcomeKind.NONE && (
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground">Became</span>
                  <ObservationOutcomeBadge kind={shown.outcomeKind} />
                  {href && (
                    <Button
                      asChild
                      variant="link"
                      size="sm"
                      className="h-auto p-0"
                    >
                      <GatedLink
                        config={
                          observation.outcomeKind === ObservationOutcomeKind.NCR
                            ? NCR_READ_ACCESS
                            : INSPECTION_READ_ACCESS
                        }
                        href={href}
                        data-testid="outcome-link"
                      >
                        Open
                        <ExternalLink className="ml-1 h-3 w-3" />
                      </GatedLink>
                    </Button>
                  )}
                </div>
              )}
            <div className="flex justify-end">
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Close
              </Button>
            </div>
          </section>
        )}
      </div>
    </SheetContent>
  );
}
