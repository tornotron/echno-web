import { InspectionStatus, compliancePercentage } from '@/types/inspection';

/** The fields of a list row the headline counts read. */
export interface StatRow {
  status: InspectionStatus;
  defectsFound: number;
  totalCheckPoints: number;
  passedCheckPoints: number;
  failedCheckPoints: number;
}

/**
 * Statuses that mean the inspection is over and its score is final. The
 * backend concludes an inspection into one of the outcome statuses rather
 * than leaving everything at COMPLETED, so an average that only counted
 * COMPLETED would miss most of the finished work.
 */
export const CONCLUDED_STATUSES: ReadonlySet<InspectionStatus> = new Set([
  InspectionStatus.COMPLETED,
  InspectionStatus.PASSED,
  InspectionStatus.PASSED_WITH_REMARKS,
  InspectionStatus.FAILED,
]);

/** Headline counts for an Inspections list page. */
export interface InspectionListStats {
  /** Every match on the server, whatever was read. */
  total: number;
  scheduled: number;
  inProgress: number;
  /** Scheduled or in progress. */
  open: number;
  concluded: number;
  /** Average compliance across concluded inspections, as a whole percent. */
  compliance: number;
  defects: number;
  /**
   * True when the server holds more matches than were read, so every count
   * but `total` covers the rows read rather than all of them.
   */
  sampled: boolean;
}

/**
 * Works out the headline counts from the rows read and the server's total.
 *
 * @param rows - The rows read for the counts.
 * @param total - The number of matches the server reported.
 */
export function inspectionListStats(
  rows: readonly StatRow[],
  total: number
): InspectionListStats {
  let scheduled = 0;
  let inProgress = 0;
  let defects = 0;
  let complianceSum = 0;
  let concluded = 0;
  for (const row of rows) {
    if (row.status === InspectionStatus.SCHEDULED) scheduled += 1;
    if (row.status === InspectionStatus.IN_PROGRESS) inProgress += 1;
    defects += row.defectsFound;
    if (CONCLUDED_STATUSES.has(row.status)) {
      concluded += 1;
      complianceSum += compliancePercentage(row);
    }
  }
  return {
    total,
    scheduled,
    inProgress,
    open: scheduled + inProgress,
    concluded,
    compliance: concluded === 0 ? 0 : Math.round(complianceSum / concluded),
    defects,
    sampled: total > rows.length,
  };
}
