'use client';

import { format } from 'date-fns';
import { Clock, FileText, ImageOff, MapPin, User } from 'lucide-react';
import { AttachmentType } from '@tornotron/echno-core/attachment/types';
import type { Observation } from '@tornotron/echno-core/inspection/types';
import type { ObservationEvidenceState } from '@/hooks/inspection';
import { Skeleton } from '@/components/shadcn/skeleton';
import { SpatialBreadcrumb } from '@/components/shared/spatial-breadcrumb';
import {
  ObservationConfidence,
  ObservationOutcomeBadge,
  ObservationSourceBadge,
  ObservationStatusBadge,
} from './observation-badges';

const COVER = 'size-16 shrink-0 rounded-lg sm:size-20';

/** The first photo, which opens full size, and what else was attached. */
function ObservationCover({
  evidence,
}: {
  evidence: ObservationEvidenceState | undefined;
}) {
  if (evidence?.isLoading) return <Skeleton className={COVER} />;
  const files = evidence?.attachments ?? [];
  const photo = files.find((file) => file.fileType === AttachmentType.image);
  if (!photo) {
    const Icon = files.length > 0 ? FileText : ImageOff;
    return (
      <div
        className={`${COVER} bg-muted text-muted-foreground grid place-items-center`}
      >
        <Icon aria-hidden="true" className="size-5" />
        <span className="sr-only">No photo</span>
      </div>
    );
  }
  return (
    // Opening the photo must not also open the review drawer behind it.
    <a
      href={photo.file}
      target="_blank"
      rel="noreferrer"
      title={photo.fileName}
      onClick={(event) => event.stopPropagation()}
      className={`${COVER} focus-visible:ring-ring relative overflow-hidden border focus-visible:ring-2 focus-visible:outline-none`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={photo.file}
        alt={photo.fileName}
        className="h-full w-full object-cover"
      />
      {files.length > 1 && (
        <span className="bg-card text-card-foreground absolute right-1 bottom-1 rounded-full px-1.5 text-xs font-medium tabular-nums">
          +{files.length - 1}
        </span>
      )}
    </a>
  );
}

/**
 * One observation in the queue: its photo, what was seen, where the decision
 * stands, then the source, the place, the person and the time. The whole row
 * opens the review drawer; the title is the button a keyboard reaches.
 */
export function ObservationRow({
  observation,
  evidence,
  reportedBy,
  onOpen,
}: {
  observation: Observation;
  evidence: ObservationEvidenceState | undefined;
  /** Who saw it, when a person did and the directory knows them. */
  reportedBy: string | undefined;
  onOpen: () => void;
}) {
  const hasPlace =
    (observation.spatialPath?.length ?? 0) > 0 ||
    Boolean(observation.locationNote);
  return (
    <li
      data-testid="observation-row"
      onClick={onOpen}
      className="hover:bg-muted/50 flex cursor-pointer items-start gap-4 px-4 py-4 transition-colors sm:px-5"
    >
      <ObservationCover evidence={evidence} />
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1.5">
          <button
            type="button"
            aria-label={`Review ${observation.title}`}
            className="focus-visible:ring-ring min-w-0 rounded-sm text-left font-medium [overflow-wrap:anywhere] hover:underline focus-visible:ring-2 focus-visible:outline-none"
          >
            {observation.title}
          </button>
          <div className="flex flex-wrap items-center gap-1.5">
            <ObservationOutcomeBadge kind={observation.outcomeKind} />
            <ObservationStatusBadge status={observation.reviewStatus} />
          </div>
        </div>
        {observation.description && (
          <p className="text-muted-foreground line-clamp-2 max-w-prose text-sm">
            {observation.description}
          </p>
        )}
        <div className="text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
          <span className="flex items-center gap-1.5">
            <ObservationSourceBadge observation={observation} />
            <ObservationConfidence confidence={observation.confidence} />
          </span>
          {hasPlace && (
            <span className="flex min-w-0 items-center gap-1.5">
              <MapPin aria-hidden="true" className="size-3.5 shrink-0" />
              <SpatialBreadcrumb
                path={observation.spatialPath}
                fallback={observation.locationNote}
              />
            </span>
          )}
          {reportedBy && (
            <span className="flex items-center gap-1.5">
              <User aria-hidden="true" className="size-3.5 shrink-0" />
              {reportedBy}
            </span>
          )}
          {observation.observedAt && (
            <span className="flex items-center gap-1.5 tabular-nums">
              <Clock aria-hidden="true" className="size-3.5 shrink-0" />
              {format(new Date(observation.observedAt), 'd MMM yyyy, HH:mm')}
            </span>
          )}
        </div>
      </div>
    </li>
  );
}
