import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  inspectionService as coreInspectionService,
  type InspectionSummaryListParams,
} from '@tornotron/echno-core/inspection/services';
import {
  inspectionService,
  type InspectionListParams,
} from '@/services/inspection-service';
import { InspectionType } from '@/types/inspection';
import { inspectionKeys } from './inspection-keys';

/**
 * Fetches inspections for the current organization, optionally filtered.
 *
 * The list endpoint accepts `projectId`, `status`, `type`, `category`, `trade`
 * and `result`, so a caller that wants a subset should pass it here rather
 * than fetch everything and narrow in the browser: narrowing client-side only
 * ever sees the rows already in hand.
 */
export const useInspections = (params?: InspectionListParams) =>
  useQuery({
    queryKey: params ? inspectionKeys.list(params) : inspectionKeys.lists(),
    queryFn: () => inspectionService.getAll(params),
  });

/**
 * One server page of inspections with its totals. Search, filters and paging
 * all run on the server, so the totals count every match rather than the rows
 * in hand. The previous page stays on screen while the next one loads, so the
 * list does not collapse to a placeholder on every page turn.
 */
export const useInspectionPage = (params: InspectionSummaryListParams) =>
  useQuery({
    queryKey: inspectionKeys.page(params),
    queryFn: () => coreInspectionService.getPage(params),
    placeholderData: keepPreviousData,
  });

/**
 * The rows the headline counts are worked out from: list summaries (no check
 * items), as many as the server serves in one page. The total always comes
 * from the server; past that many rows the other counts cover the latest
 * ones, and `inspectionListStats` says so.
 */
export const STATS_READ_SIZE = 500;

export const useInspectionStatsRows = (params: InspectionListParams = {}) =>
  useQuery({
    queryKey: inspectionKeys.stats(params),
    queryFn: () =>
      coreInspectionService.getSummaryPage({
        ...params,
        page: 0,
        size: STATS_READ_SIZE,
      }),
  });

// Compliance-type inspections for a single project, used by the project
// compliance tab. Only enabled once a project id is available.
export const useComplianceInspectionsByProject = (projectId?: number) => {
  const params = { projectId, type: InspectionType.COMPLIANCE };
  return useQuery({
    queryKey: inspectionKeys.list(params),
    queryFn: () => inspectionService.getAll(params),
    enabled: projectId !== undefined,
  });
};

/**
 * Fetches a single inspection by id. Stays disabled until `id` is a non-empty
 * string, so it is safe to call before the route param resolves.
 */
export const useInspectionById = (id: string) =>
  useQuery({
    queryKey: inspectionKeys.detail(id),
    queryFn: () => inspectionService.getById(id),
    enabled: !!id,
  });
