import type { InspectionListParams } from '@/services/inspection-service';
import type { InspectionSummaryListParams } from '@tornotron/echno-core/inspection/services';

export const inspectionKeys = {
  all: ['inspections'] as const,
  lists: () => [...inspectionKeys.all, 'list'] as const,
  // Filtered list variant. It nests under `lists()`, so invalidating the
  // `lists()` prefix (as the mutation hooks do) also invalidates every
  // filtered list.
  list: (params: InspectionListParams) =>
    [...inspectionKeys.lists(), params] as const,
  // One server page of the list. Nested under `lists()` for the same reason.
  page: (params: InspectionSummaryListParams) =>
    [...inspectionKeys.lists(), 'page', params] as const,
  // The rows read for the headline counts.
  stats: (params: InspectionListParams) =>
    [...inspectionKeys.lists(), 'stats', params] as const,
  detail: (id: string) => [...inspectionKeys.all, 'detail', id] as const,
};
