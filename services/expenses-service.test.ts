import { afterEach, describe, expect, spyOn, test } from 'bun:test';

import { api, ApiError } from '@/lib/api/api-client';
import { logger } from '@/lib/logger';
import { expensesService, parseExpense, toPayload } from './expenses-service';

let restore: (() => void)[] = [];
afterEach(() => {
  for (const undo of restore) undo();
  restore = [];
});

function answer(method: 'get' | 'post' | 'put' | 'delete', reply: unknown) {
  const spy = spyOn(api, method).mockImplementation(
    (async () => reply) as never
  );
  restore.push(() => spy.mockRestore());
  return spy;
}

const row = {
  id: 1,
  amount: '1500.50',
  status: 'paid',
  employeeId: '4',
  vendorId: '',
};

describe('reading an expense', () => {
  test.each([
    // status, payment status, paid, balance
    ['draft', 'unpaid', 0, 100],
    ['paid', 'paid', 100, 0],
    ['reimbursed', 'reimbursed', 100, 0],
    ['nonsense', 'unpaid', 0, 100],
  ])('%p', (status, paymentStatus, paidAmount, balanceAmount) => {
    expect(parseExpense({ id: 1, amount: 100, status })).toMatchObject({
      paymentStatus,
      paidAmount,
      balanceAmount,
    });
  });

  test('numbers arrive as strings and blank ids stay unset', () => {
    expect(parseExpense(row)).toMatchObject({
      amount: 1500.5,
      totalAmount: 1500.5,
      currency: 'INR',
      employeeId: 4,
      vendorId: undefined,
      expenseNumber: '1',
    });
  });

  test('a row with no id is refused', () => {
    expect(() => parseExpense({ amount: 1 })).toThrow('missing id');
  });

  test.each([
    [undefined],
    [null],
    [''],
    [' '],
    ['abc'],
    [true],
    [[]],
    [Infinity],
  ])('an amount of %p is refused', (amount) => {
    expect(() => parseExpense({ id: 1, amount })).toThrow('unreadable amount');
  });

  test('a real zero is kept', () => {
    expect(parseExpense({ id: 1, amount: '0.00' }).amount).toBe(0);
  });
});

describe('writing an expense', () => {
  test('the date sent is the local day and blank text is left out', () => {
    const payload = toPayload({
      amount: 0,
      expenseDate: new Date(2026, 0, 1, 0, 5),
      notes: '  ',
    });
    expect(payload).toMatchObject({ amount: 0, expenseDate: '2026-01-01' });
    expect(payload.notes).toBeUndefined();
  });
});

describe('expense requests', () => {
  test('a list may arrive bare or paged', async () => {
    const get = answer('get', [row]);
    expect(await expensesService.getAll()).toHaveLength(1);
    get.mockImplementation((async () => ({ content: [row] })) as never);
    expect(await expensesService.getAll()).toHaveLength(1);
    expect(get.mock.calls[0]![0]).toBe('/expenses/web/paginated');
  });

  test('each call uses its own verb and path', async () => {
    const get = answer('get', row);
    const post = answer('post', row);
    const put = answer('put', row);
    const remove = answer('delete', undefined);
    await expensesService.getById(1);
    await expensesService.create({ amount: 5 });
    await expensesService.update(1, { amount: 6 });
    await expensesService.remove(1);
    expect(get.mock.calls[0]![0]).toBe('/expenses/web/1');
    expect(post.mock.calls[0]![0]).toBe('/expenses/web');
    expect(put.mock.calls[0]![0]).toBe('/expenses/web/1');
    expect(remove.mock.calls[0]![0]).toBe('/expenses/web/1');
  });

  test('an unreadable row is a 422', async () => {
    const quiet = spyOn(logger, 'error').mockImplementation(
      (() => {}) as never
    );
    restore.push(() => quiet.mockRestore());
    answer('get', {});
    const error = await expensesService.getById(1).catch((error_) => error_);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(422);
  });
});
