/**
 * Sub-contract figures (echno-backend#1130): the request the read sends, and
 * that a payload missing a figure fails the read rather than showing a zero.
 */
import { afterEach, describe, expect, spyOn, test } from 'bun:test';
import { api } from '@/lib/api/api-client';
import { subContractsService } from './sub-contracts-service';

afterEach(() => {
  (api.get as unknown as { mockRestore?: () => void }).mockRestore?.();
});

const figures = {
  total: 7,
  byStatus: {
    draft: 1,
    active: 4,
    onHold: 0,
    completed: 2,
    terminated: 0,
    expired: 0,
  },
  byType: { lumpsum: 5, itemRate: 2 },
  active: 4,
  committedValue: 25_000_000,
  totalPaid: 5_000_000,
  totalDue: 12_500_000,
};

describe('sub-contract figures', () => {
  test('send the project and keep the figures', async () => {
    const get = spyOn(api, 'get').mockResolvedValue(figures);

    const stats = await subContractsService.getStats({ projectId: 3 });

    expect(get).toHaveBeenCalledWith('/sub-contracts/web/stats', {
      projectId: 3,
    });
    expect(stats.committedValue).toBe(25_000_000);
    expect(stats.byStatus.active).toBe(4);
  });

  test('a null figure is an error, never a zero', async () => {
    spyOn(api, 'get').mockResolvedValue({ ...figures, totalDue: null });

    await expect(subContractsService.getStats()).rejects.toThrow();
  });

  test('a body without the figures is an error', async () => {
    spyOn(api, 'get').mockResolvedValue({ total: 7 });

    await expect(subContractsService.getStats()).rejects.toThrow();
  });
});
