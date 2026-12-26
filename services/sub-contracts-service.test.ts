import { describe, expect, test } from 'bun:test';
import {
  ContractPaymentStatus,
  ContractStatus,
  ContractType,
} from '@/types/third-party/sub-contract';
import type { SubContractFormValues } from '@/features/sub-contracts/components/sub-contract-form';
import {
  commercialTermErrors,
  derivePaymentStatus,
  parseSubContract,
  toPayload,
} from './sub-contracts-service';

describe('derivePaymentStatus (MONEY)', () => {
  test('nothing paid is notStarted', () => {
    expect(derivePaymentStatus(1000, 0)).toBe(ContractPaymentStatus.notStarted);
    expect(derivePaymentStatus(1000, -5)).toBe(
      ContractPaymentStatus.notStarted
    );
  });

  test('paid at or above the value is fullyPaid', () => {
    expect(derivePaymentStatus(1000, 1000)).toBe(
      ContractPaymentStatus.fullyPaid
    );
    expect(derivePaymentStatus(1000, 1500)).toBe(
      ContractPaymentStatus.fullyPaid
    );
  });

  test('a partial payment is inProgress', () => {
    expect(derivePaymentStatus(1000, 400)).toBe(
      ContractPaymentStatus.inProgress
    );
  });
});

describe('parseSubContract', () => {
  test('throws when the id is missing', () => {
    expect(() => parseSubContract({})).toThrow('missing id');
  });

  test('totalDue falls back to contractValue - totalPaid when null', () => {
    const sc = parseSubContract({
      id: 1,
      contractValue: 1000,
      totalPaid: 300,
    });
    expect(sc.totalDue).toBe(700);
  });

  test('an explicit totalDue is used as-is', () => {
    const sc = parseSubContract({
      id: 1,
      contractValue: 1000,
      totalPaid: 300,
      totalDue: 650,
    });
    expect(sc.totalDue).toBe(650);
  });

  test('an unknown enum value falls back to the default', () => {
    const sc = parseSubContract({ id: 1, type: 'nonsense', status: 'nope' });
    expect(sc.type).toBe(ContractType.lumpsum);
    expect(sc.status).toBe(ContractStatus.active);
  });

  test('a valid enum value is preserved', () => {
    const sc = parseSubContract({
      id: 1,
      type: ContractType.costPlus,
      status: ContractStatus.completed,
    });
    expect(sc.type).toBe(ContractType.costPlus);
    expect(sc.status).toBe(ContractStatus.completed);
  });

  test('duration is the whole-day gap between start and end', () => {
    const sc = parseSubContract({
      id: 1,
      startDate: '2026-01-01',
      endDate: '2026-01-11',
    });
    expect(sc.duration).toBe(10);
  });

  test('contractName defaults to empty and contractId falls back to the id', () => {
    const sc = parseSubContract({ id: 42 });
    expect(sc.contractName).toBe('');
    expect(sc.contractId).toBe('42');
  });

  test('derives the payment status from the amounts', () => {
    const sc = parseSubContract({
      id: 1,
      contractValue: 1000,
      totalPaid: 1000,
    });
    expect(sc.paymentStatus).toBe(ContractPaymentStatus.fullyPaid);
  });

  test('prefers the payment status the backend derived', () => {
    // The backend knows the end date, so it can say overdue (echno-backend#863).
    const sc = parseSubContract({
      id: 1,
      contractValue: 1000,
      totalPaid: 200,
      paymentStatus: 'overdue',
    });
    expect(sc.paymentStatus).toBe(ContractPaymentStatus.overdue);
  });
});

function formValues(over: Record<string, unknown>): SubContractFormValues {
  return {
    contractId: '',
    contractName: '',
    contractorName: '',
    contactPerson: '',
    phone: '',
    email: '',
    address: '',
    gstNumber: '',
    panNumber: '',
    workType: '',
    status: '',
    scope: '',
    contractValue: 0,
    totalPaid: 0,
    totalDue: 0,
    completionPercentage: 0,
    paymentTerms: '',
    startDate: '',
    endDate: '',
    bankName: '',
    accountNumber: '',
    ifscCode: '',
    notes: '',
    milestones: [],
    ...over,
  } as unknown as SubContractFormValues;
}

describe('toPayload', () => {
  test('expands the flat contractor fields onto prefixed backend names', () => {
    const payload = toPayload(
      formValues({
        contractId: 'SC-1',
        contractorName: 'ACME',
        contactPerson: 'Sam',
        phone: '999',
        email: 'a@b.com',
        address: 'MG Road',
        gstNumber: 'GST1',
        accountNumber: 'AC1',
        ifscCode: 'IF1',
      })
    );
    expect(payload.contractorContactPerson).toBe('Sam');
    expect(payload.contractorPhone).toBe('999');
    expect(payload.contractorEmail).toBe('a@b.com');
    expect(payload.contractorAddress).toBe('MG Road');
    expect(payload.contractorGst).toBe('GST1');
    expect(payload.bankAccountNumber).toBe('AC1');
    expect(payload.bankIfsc).toBe('IF1');
  });

  test('contractName falls back to contractorName when contractId is blank', () => {
    const payload = toPayload(
      formValues({ contractId: '', contractorName: 'ACME' })
    );
    expect(payload.contractName).toBe('ACME');
  });

  test('contractName uses the contractId when present', () => {
    const payload = toPayload(
      formValues({ contractId: 'SC-9', contractorName: 'ACME' })
    );
    expect(payload.contractName).toBe('SC-9');
  });

  test('blank optional strings become undefined', () => {
    const payload = toPayload(formValues({ notes: '   ', paymentTerms: '' }));
    expect(payload.notes).toBeUndefined();
    expect(payload.paymentTerms).toBeUndefined();
  });

  test('maps milestones onto the backend shape', () => {
    const payload = toPayload(
      formValues({
        milestones: [
          {
            name: 'M1',
            percentage: 25,
            amount: 250,
            status: 'pending',
            date: '2026-02-01',
          },
        ],
      })
    );
    expect(payload.milestones).toEqual([
      {
        name: 'M1',
        paymentPercentage: 25,
        amount: 250,
        status: 'pending',
        targetDate: '2026-02-01',
        wbsElementId: null,
      },
    ]);
  });

  test('a milestone carries its schedule milestone, and none unlinks it', () => {
    const payload = toPayload(
      formValues({
        milestones: [
          {
            name: 'Plinth',
            percentage: 10,
            amount: 0,
            status: 'pending',
            date: '',
            wbsElementId: 88,
          },
          {
            name: 'Roof',
            percentage: 15,
            amount: 0,
            status: 'pending',
            date: '',
          },
        ],
      })
    );
    const milestones = payload.milestones as Record<string, unknown>[];
    expect(milestones[0].wbsElementId).toBe(88);
    expect(milestones[1].wbsElementId).toBeNull();
  });

  test('a saved milestone keeps its id so an edit updates it in place', () => {
    const payload = toPayload(
      formValues({
        milestones: [
          {
            id: 41,
            name: 'Plinth',
            description: 'Up to plinth beam',
            percentage: 10,
            amount: 0,
            status: 'pending',
            date: '',
          },
          {
            name: 'Roof',
            percentage: 15,
            amount: 0,
            status: 'pending',
            date: '',
          },
        ],
      })
    );
    const milestones = payload.milestones as Record<string, unknown>[];
    expect(milestones[0].id).toBe(41);
    expect(milestones[0].description).toBe('Up to plinth beam');
    expect(milestones[1].id).toBeUndefined();
  });

  test('the project, retention and advance go to the backend as numbers', () => {
    const payload = toPayload(
      formValues({
        projectId: '7',
        projectName: 'QA-Velachery Residential Towers',
        retentionPercentage: '5',
        mobilizationAdvance: '250000',
      })
    );
    expect(payload.projectId).toBe(7);
    expect(payload.projectName).toBe('QA-Velachery Residential Towers');
    expect(payload.retentionPercentage).toBe(5);
    expect(payload.mobilizationAdvance).toBe(250_000);
    const blank = toPayload(
      formValues({
        projectId: '',
        retentionPercentage: '',
        mobilizationAdvance: 'abc',
      })
    );
    expect(blank.projectId).toBeUndefined();
    expect(blank.retentionPercentage).toBeUndefined();
    expect(blank.mobilizationAdvance).toBeUndefined();
  });
});

describe('commercialTermErrors', () => {
  test('refuses retention the payload would drop or that passes 100', () => {
    expect(
      commercialTermErrors({
        retentionPercentage: '5%',
        mobilizationAdvance: '',
      })
    ).toHaveProperty('retentionPercentage');
    expect(
      commercialTermErrors({
        retentionPercentage: '5,5',
        mobilizationAdvance: '',
      })
    ).toHaveProperty('retentionPercentage');
    expect(
      commercialTermErrors({
        retentionPercentage: '101',
        mobilizationAdvance: '',
      })
    ).toHaveProperty('retentionPercentage');
    expect(
      commercialTermErrors({
        retentionPercentage: '',
        mobilizationAdvance: '1,00,000',
      })
    ).toHaveProperty('mobilizationAdvance');
  });

  test('accepts blanks and plain numbers', () => {
    expect(
      commercialTermErrors({ retentionPercentage: '', mobilizationAdvance: '' })
    ).toEqual({});
    expect(
      commercialTermErrors({
        retentionPercentage: '5.5',
        mobilizationAdvance: '100000',
      })
    ).toEqual({});
  });
});

describe('sub-contract money that is missing', () => {
  test('is left unrecorded, never 0', () => {
    const contract = parseSubContract({
      id: 11,
      contractValue: '6572000.00',
      totalPaid: null,
      totalDue: null,
      milestones: [{ id: 1, amount: null }],
    });
    expect(contract.totalPaid).toBeUndefined();
    expect(contract.totalDue).toBeUndefined();
    expect(contract.milestones[0]?.amount).toBeUndefined();
    expect(parseSubContract({ id: 1 }).contractValue).toBeUndefined();
  });

  test('keeps a real zero', () => {
    const contract = parseSubContract({
      id: 1,
      contractValue: 0,
      totalPaid: 0,
    });
    expect(contract.contractValue).toBe(0);
    expect(contract.totalDue).toBe(0);
  });

  test('refuses an unreadable amount', () => {
    expect(() => parseSubContract({ id: 1, contractValue: 'n/a' })).toThrow();
    expect(() =>
      parseSubContract({ id: 1, milestones: [{ amount: '' }] })
    ).toThrow();
  });
});
