'use client';

import { useRouter, useParams } from 'next/navigation';
import { Loader2, Save } from 'lucide-react';
import {
  getErrorTitle,
  getErrorMessage,
  readChecklistIncomplete,
  readRequiredPhotosMissing,
} from '@tornotron/echno-core';
import { useInspectionById, useUpdateInspection } from '@/hooks/inspection';
import type {
  UpdateInspectionRequest,
  InspectionType,
  InspectionStatus,
  InspectionResult,
} from '@/types/inspection';
import { PageHeader } from '@/components/common';
import { Button } from '@/components/shadcn/button';
import { routes } from '@/nav';
import { toast } from '@/lib/styles/toast-styles';
import {
  InspectionForm,
  INSPECTION_FORM_ID,
  type InspectionFormSubmitData,
} from '@/features/inspections/components';
import { AccessGate } from '@/components/common/access-gate';
import { INSPECTION_EDIT_ACCESS } from '@/nav/access/roles';
import { PageSkeleton } from '@/components/common/page-skeleton';
import { EmptyState } from '@/components/common';
import { Card } from '@/components/shadcn/card';

/** "Category / check point; ..." for a toast that names the rows a refusal is about. */
function namedItems(items: { category: string; checkPoint: string }[]): string {
  return items
    .map((item) => `${item.category} / ${item.checkPoint}`)
    .join('; ');
}

function EditInspectionPageContent() {
  const router = useRouter();
  const params = useParams();
  const inspectionId = params.id as string;

  const { data: inspectionData, isLoading } = useInspectionById(inspectionId);
  const { mutate: updateInspection, isPending } = useUpdateInspection();

  function handleSubmit(data: InspectionFormSubmitData) {
    if (!inspectionData) return;
    const { fields, checkItems } = data;

    // PUT is a full replacement. The checkpoints come from the form, which was
    // seeded with the existing ones, so an untouched form saves them back
    // unchanged and an edited one replaces them. Defects are not edited here,
    // so those existing rows are threaded through as they are. The summary
    // counts are recomputed server-side from both.
    const req: UpdateInspectionRequest = {
      title: fields.title,
      type: fields.type as InspectionType,
      status: fields.status as InspectionStatus,
      result: (fields.result || undefined) as InspectionResult | undefined,
      projectId: Number.parseInt(fields.projectId),
      spatialNodeId: fields.spatialNodeId || null,
      trade: fields.trade || undefined,
      location: fields.location,
      areaInspected: fields.areaInspected,
      scheduledDate: fields.scheduledDate,
      inspectorId: Number.parseInt(fields.inspectorId),
      drawingReference: fields.drawingReference.trim() || undefined,
      scheduledTime: fields.scheduledTime.trim() || undefined,
      clientRepresentative: fields.clientRepresentative.trim() || undefined,
      weatherConditions: fields.weatherConditions.trim() || undefined,
      temperature: fields.temperature.trim() || undefined,
      checkItems,
      defects: inspectionData.defects.map((defect) => ({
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
    };

    updateInspection(
      { id: inspectionId, req },
      {
        onSuccess: () => {
          toast.success('Inspection updated successfully!');
          router.push(routes.inspections.detail(inspectionId).href);
        },
        onError: (err) => {
          // A status move into completed, or straight to a verdict, is refused
          // while check points are pending; the body names them, so say which.
          // The same move is refused while a check point that requires a
          // photo has none; that body names them too.
          const refused = readChecklistIncomplete(err);
          const noPhotos = readRequiredPhotosMissing(err);
          toast.error(getErrorTitle(err, 'Failed to update inspection'), {
            description: refused
              ? `${refused.message} Unanswered: ${namedItems(refused.unansweredItems)}`
              : noPhotos
                ? `${noPhotos.message} Photos are added from Record results.`
                : getErrorMessage(err),
          });
        },
      }
    );
  }

  if (isLoading) {
    return <PageSkeleton variant="form" />;
  }

  if (!inspectionData) {
    return (
      <Card className="py-0">
        <EmptyState
          title="Inspection not found"
          description="It may have been deleted, or you may not have access to it."
        />
      </Card>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        sticky
        title="Edit Inspection"
        description="Update inspection details and results"
        actions={
          <>
            <Button
              variant="outline"
              onClick={() => router.back()}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form={INSPECTION_FORM_ID}
              disabled={isPending}
            >
              {isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  Save Changes
                </>
              )}
            </Button>
          </>
        }
      />
      <InspectionForm
        mode="edit"
        inspection={inspectionData}
        onSubmit={handleSubmit}
      />
    </div>
  );
}

export default function EditInspectionPage() {
  return (
    <AccessGate
      config={INSPECTION_EDIT_ACCESS}
      subject="edit inspections"
      allowed="roles your organization has given this permission"
      backHref={routes.inspections.href}
      backLabel="Back to Inspections"
    >
      <EditInspectionPageContent />
    </AccessGate>
  );
}
