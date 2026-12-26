/**
 * The unpaged list endpoints stop at 500 rows, so the registers that search
 * and total their rows read the paged variant to its last page.
 */
import { afterEach, describe, expect, spyOn, test } from 'bun:test';
import { api } from '@/lib/api/api-client';
import { assetsService } from './assets-service';
import { expensesService } from './expenses-service';
import { receiptsService } from './receipts-service';
import { stockAdjustmentsService } from './stock-adjustments-service';
import { subContractsService } from './sub-contracts-service';

let get: ReturnType<typeof spyOn> | undefined;
afterEach(() => get?.mockRestore());

const LISTS: [string, { getAll(): Promise<unknown[]> }, string][] = [
  ['assets', assetsService, '/assets/web/paginated'],
  ['expenses', expensesService, '/expenses/web/paginated'],
  ['receipts', receiptsService, '/receipts/web/paginated'],
  [
    'stock adjustments',
    stockAdjustmentsService,
    '/stock-adjustments/web/paginated',
  ],
  ['sub-contracts', subContractsService, '/sub-contracts/web/paginated'],
];

describe('whole-list reads', () => {
  test.each(LISTS)('%s are read from the paged endpoint', async (...row) => {
    const [, service, url] = row;
    get = spyOn(api, 'get').mockResolvedValue({
      content: [],
      page: 0,
      totalPages: 1,
    } as never);

    expect(await service.getAll()).toEqual([]);
    expect(get.mock.calls[0]).toEqual([url, { pageNo: 0, pageSize: 500 }]);
  });
});
