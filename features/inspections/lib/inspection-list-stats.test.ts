import { describe, expect, test } from 'bun:test';
import { InspectionStatus } from '@/types/inspection';
import { inspectionListStats, type StatRow } from './inspection-list-stats';

function row(status: InspectionStatus, over: Partial<StatRow> = {}): StatRow {
  return {
    status,
    defectsFound: 0,
    totalCheckPoints: 10,
    passedCheckPoints: 10,
    failedCheckPoints: 0,
    ...over,
  };
}

describe('inspectionListStats', () => {
  test('counts open, concluded and defects from the rows', () => {
    const stats = inspectionListStats(
      [
        row(InspectionStatus.SCHEDULED),
        row(InspectionStatus.IN_PROGRESS, { defectsFound: 2 }),
        row(InspectionStatus.PASSED),
        row(InspectionStatus.FAILED, {
          passedCheckPoints: 5,
          failedCheckPoints: 5,
          defectsFound: 1,
        }),
      ],
      4
    );
    expect(stats).toMatchObject({
      total: 4,
      scheduled: 1,
      inProgress: 1,
      open: 2,
      concluded: 2,
      defects: 3,
      sampled: false,
    });
    expect(stats.compliance).toBeGreaterThan(0);
  });

  test('the total is the server count, and a short read is flagged', () => {
    const stats = inspectionListStats([row(InspectionStatus.SCHEDULED)], 650);
    expect(stats.total).toBe(650);
    expect(stats.sampled).toBe(true);
  });

  test('no concluded rows means no compliance figure, not NaN', () => {
    expect(inspectionListStats([], 0).compliance).toBe(0);
  });
});
