import { describe, expect, test } from 'bun:test';
import { EmployeeStatus } from '@tornotron/echno-core/employee/types';
import { NcrStatus } from '@/types/inspection';
import {
  ConstructionInvoiceStatus,
  type ConstructionInvoice,
} from '@/types/finance/invoice';
import {
  isInvoiceOverdue,
  selectFinanceAttention,
  selectInspectionAttention,
  selectWorkforceAttention,
} from './attention';

const now = new Date('2026-12-31T10:00:00');

describe('selectInspectionAttention', () => {
  const scheduled = [
    {
      id: 'a',
      inspectionNumber: 'INS-3',
      title: 'Slab',
      scheduledDate: '2026-12-20',
    },
    {
      id: 'b',
      inspectionNumber: 'INS-1',
      title: 'Rebar',
      scheduledDate: '2026-12-02',
    },
    {
      id: 'c',
      inspectionNumber: 'INS-9',
      title: 'Today',
      scheduledDate: '2026-12-31',
    },
    { id: 'd', inspectionNumber: 'INS-7', title: 'No date' },
  ];
  const ncrs = [
    {
      id: 'n2',
      ncrNumber: 'NCR-2',
      title: 'Crack',
      status: NcrStatus.OPEN,
      targetDate: '2027-01-09',
    },
    {
      id: 'n1',
      ncrNumber: 'NCR-1',
      title: 'Honeycomb',
      status: NcrStatus.OPEN,
      targetDate: '2027-01-02',
    },
    { id: 'n3', ncrNumber: 'NCR-3', title: 'Closed', status: NcrStatus.CLOSED },
  ];

  test('lists past-date inspections oldest first, then open NCRs by target date', () => {
    const { items, total } = selectInspectionAttention(scheduled, ncrs, now);
    expect(items.map((i) => i.key)).toEqual([
      'inspection-b',
      'inspection-a',
      'ncr-n1',
      'ncr-n2',
    ]);
    expect(total).toBe(4);
    expect(items[0]!.href).toBe('/users/dashboard/inspections/b');
    expect(items[2]!.href).toBe('/users/dashboard/inspections/ncr/n1');
  });

  test('counts the open NCRs the server holds beyond the page read', () => {
    const { total } = selectInspectionAttention([], ncrs, now, {
      openNcrTotal: 12,
    });
    expect(total).toBe(12);
  });
});

function invoice(
  id: string,
  status: ConstructionInvoiceStatus,
  dueDate: string | undefined,
  balanceAmount = 1000
) {
  return {
    id,
    invoiceNumber: `INV-${id}`,
    status,
    dueDate,
    issueDate: '2026-11-01',
    balanceAmount,
    totalAmount: 5000,
  } as ConstructionInvoice;
}

describe('selectFinanceAttention', () => {
  test('an invoice is overdue when it still owes money past its due date', () => {
    const S = ConstructionInvoiceStatus;
    expect(isInvoiceOverdue(invoice('1', S.SENT, '2026-12-01'), now)).toBe(
      true
    );
    expect(isInvoiceOverdue(invoice('2', S.OVERDUE, undefined), now)).toBe(
      true
    );
    expect(isInvoiceOverdue(invoice('3', S.SENT, '2026-12-31'), now)).toBe(
      false
    );
    expect(isInvoiceOverdue(invoice('4', S.SENT, '2026-12-01', 0), now)).toBe(
      false
    );
    expect(isInvoiceOverdue(invoice('5', S.PAID, '2026-12-01'), now)).toBe(
      false
    );
    expect(isInvoiceOverdue(invoice('6', S.CANCELLED, '2026-12-01'), now)).toBe(
      false
    );
  });

  test('lists overdue invoices longest overdue first, then those awaiting approval', () => {
    const S = ConstructionInvoiceStatus;
    const { items, total } = selectFinanceAttention(
      [
        invoice('p', S.PENDING, '2027-02-01'),
        invoice('late', S.APPROVED, '2026-12-20'),
        invoice('later', S.PARTIALLY_PAID, '2026-11-15'),
        invoice('paid', S.PAID, '2026-10-01'),
      ],
      now
    );
    expect(items.map((i) => i.key)).toEqual([
      'overdue-later',
      'overdue-late',
      'pending-p',
    ]);
    expect(total).toBe(3);
    expect(items[2]!.href).toBe('/users/dashboard/finance/invoices/p');
  });
});

describe('selectWorkforceAttention', () => {
  test('lists suspended, then probation, then on leave, and skips the rest', () => {
    const { items } = selectWorkforceAttention([
      {
        id: 1,
        name: 'Beena',
        status: EmployeeStatus.onLeave,
        designation: 'Engineer',
      },
      {
        id: 2,
        name: 'Arun',
        status: EmployeeStatus.probation,
        designation: 'Foreman',
      },
      {
        id: 3,
        name: 'Chitra',
        status: EmployeeStatus.active,
        designation: 'QS',
      },
      { id: 4, name: 'Dev', status: EmployeeStatus.suspended, designation: '' },
    ]);
    expect(items.map((i) => i.key)).toEqual([
      'employee-4',
      'employee-2',
      'employee-1',
    ]);
    expect(items[0]!.href).toBe(
      '/users/dashboard/workforce/employees/employee-management/4'
    );
    expect(items[0]!.detail).not.toContain('·');
  });
});
