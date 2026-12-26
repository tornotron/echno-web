import {
  inspectionService as coreInspectionService,
  type InspectionListParams,
} from '@tornotron/echno-core/inspection/services';
import type {
  Inspection,
  CreateInspectionRequest,
  UpdateInspectionRequest,
} from '@tornotron/echno-core/inspection/types';

export type { InspectionListParams } from '@tornotron/echno-core/inspection/services';

/**
 * Inspections.
 *
 * Compliance generation used to live here as `regenerateCompliance`, issued
 * through the shared client with a stretched timeout because it waited on an
 * external model inside the request. No budget could make that work: the run
 * outgrows the sixty-second edge timeout once a jurisdiction has about forty
 * rules. It is now a queued job with its own endpoints and its own service,
 * `complianceJobService`.
 */
export const inspectionService = {
  async getAll(params?: InspectionListParams): Promise<Inspection[]> {
    return coreInspectionService.getAll(params);
  },
  async getById(id: string): Promise<Inspection> {
    return coreInspectionService.getById(id);
  },
  async create(req: CreateInspectionRequest): Promise<Inspection> {
    return coreInspectionService.create(req);
  },
  async update(id: string, req: UpdateInspectionRequest): Promise<Inspection> {
    return coreInspectionService.update(id, req);
  },
  /**
   * Fetches the server-rendered report as a Blob. The JSON api client cannot
   * carry a binary body, so this is a raw fetch against the `/api/v1` proxy,
   * which attaches the session token.
   */
  async downloadPdf(id: string): Promise<Blob> {
    const response = await fetch(`/api/v1/inspections/web/${id}/pdf`, {
      method: 'GET',
      headers: { Accept: 'application/pdf' },
    });
    if (!response.ok) {
      throw new Error(
        `Failed to download inspection report (status ${response.status})`
      );
    }
    return response.blob();
  },
};
