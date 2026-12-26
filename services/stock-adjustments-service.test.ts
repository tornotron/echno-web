import { describe, expect, test } from 'bun:test';
import type { StockAdjustmentSubmitData } from '@/features/stock-adjustments/components/stock-adjustment-form';
import {
  parseLineItem,
  parseStockAdjustment,
  toPayload,
} from './stock-adjustments-service';

function submitData(over: {
  form?: Record<string, unknown>;
  items?: Array<Record<string, unknown>>;
  source?: Record<string, unknown>;
}): StockAdjustmentSubmitData {
  return {
    form: { adjustmentReason: '', notes: '', ...over.form },
    items: over.items ?? [],
    source: over.source,
  } as unknown as StockAdjustmentSubmitData;
}

describe('toPayload carries what approval needs', () => {
  test('the project and the storage location are sent as ids', () => {
    const payload = toPayload(
      submitData({ form: { projectId: 4, storageLocationId: 7 } })
    );
    expect(payload.projectId).toBe(4);
    expect(payload.locationId).toBe(7);
  });

  test('an unset project and location collapse to undefined rather than 0', () => {
    const payload = toPayload(
      submitData({ form: { projectId: 0, storageLocationId: 0 } })
    );
    expect(payload.projectId).toBeUndefined();
    expect(payload.locationId).toBeUndefined();
  });

  test('each line names the material it adjusts', () => {
    const payload = toPayload(
      submitData({
        items: [
          { materialId: 21, openingBalance: 10, countedStock: 8, unitCost: 5 },
        ],
      })
    );
    const line = (payload.lineItems as Array<Record<string, unknown>>)[0];
    expect(line.materialId).toBe(21);
  });

  test('the opening balance and the variance are left to the server', () => {
    // echno-backend#658 stamps `systemQuantity` from the stock on every write
    // and recomputes `adjustmentQuantity` from it, so a figure sent for either
    // is discarded. Sending one anyway is what let a hand-typed "Current
    // Stock" box sit on the form for as long as it did, looking like it was
    // being used.
    const payload = toPayload(
      submitData({
        items: [
          {
            materialId: 21,
            openingBalance: 400,
            countedStock: 370,
            unitCost: 100,
          },
        ],
      })
    );
    const line = (payload.lineItems as Array<Record<string, unknown>>)[0];
    expect(line.systemQuantity).toBeUndefined();
    expect(line.adjustmentQuantity).toBeUndefined();
    expect(line.physicalQuantity).toBe(370);
  });
});

/**
 * The reference back to the document an adjustment answers.
 *
 * This is the whole of echno-web#398. A site transfer received short shows an
 * open variance and says a stock adjustment naming the transfer closes it, and
 * the payload had nowhere to say which transfer. A form could be prefilled from
 * one, could show its number on screen, and would still post a document with no
 * link back: the variance stayed open however many adjustments were raised
 * against it.
 */
describe('toPayload carries the document the adjustment answers', () => {
  test('the source reference survives submit', () => {
    const payload = toPayload(
      submitData({ source: { type: 'SITE_TRANSFER', id: 31 } })
    );
    expect(payload.sourceDocumentType).toBe('SITE_TRANSFER');
    expect(payload.sourceDocumentId).toBe(31);
  });

  test('an adjustment answering nothing sends neither half', () => {
    const payload = toPayload(submitData({}));
    expect(payload.sourceDocumentType).toBeUndefined();
    expect(payload.sourceDocumentId).toBeUndefined();
  });

  test('a half reference is dropped rather than sent as half', () => {
    // The backend refuses a type without an id and an id without a type with a
    // 400. Forwarding half of one turns a missing link into a failed save.
    const withoutId = toPayload(
      submitData({ source: { type: 'SITE_TRANSFER' } })
    );
    expect(withoutId.sourceDocumentType).toBeUndefined();
    expect(withoutId.sourceDocumentId).toBeUndefined();

    const withoutType = toPayload(submitData({ source: { id: 31 } }));
    expect(withoutType.sourceDocumentType).toBeUndefined();
    expect(withoutType.sourceDocumentId).toBeUndefined();
  });
});

describe('parseStockAdjustment reads the source reference back', () => {
  test('both halves come through', () => {
    const sa = parseStockAdjustment({
      id: 1,
      sourceDocumentType: 'SITE_TRANSFER',
      sourceDocumentId: 31,
    });
    expect(sa.sourceDocumentType).toBe('SITE_TRANSFER');
    expect(sa.sourceDocumentId).toBe(31);
  });

  test('an adjustment naming no source carries neither', () => {
    const sa = parseStockAdjustment({ id: 1 });
    expect(sa.sourceDocumentType).toBeUndefined();
    expect(sa.sourceDocumentId).toBeUndefined();
  });

  test('a half reference is read as no reference', () => {
    // Nothing writes one, so a payload carrying half is a payload nothing
    // wrote. Reading it back would put that half on the next update, which is
    // the one shape the backend refuses.
    const typeOnly = parseStockAdjustment({
      id: 1,
      sourceDocumentType: 'SITE_TRANSFER',
    });
    expect(typeOnly.sourceDocumentType).toBeUndefined();

    const idOnly = parseStockAdjustment({ id: 1, sourceDocumentId: 31 });
    expect(idOnly.sourceDocumentId).toBeUndefined();
  });
});

describe('toPayload (INVENTORY / MONEY variance)', () => {
  test('the value is the variance against the opening balance times the unit cost', () => {
    const payload = toPayload(
      submitData({
        items: [
          {
            description: 'Cement',
            openingBalance: 100,
            countedStock: 120,
            unit: 'bag',
            unitCost: 50,
            reason: 'recount',
          },
        ],
      })
    );
    const line = (payload.lineItems as Array<Record<string, unknown>>)[0];
    expect(line.physicalQuantity).toBe(120);
    expect(line.totalAdjustmentValue).toBe(1000);
  });

  test('a reduction yields a negative quantity and value', () => {
    const payload = toPayload(
      submitData({
        items: [
          {
            openingBalance: 100,
            countedStock: 80,
            unitCost: 10,
            reason: 'loss',
          },
        ],
      })
    );
    const line = (payload.lineItems as Array<Record<string, unknown>>)[0];
    expect(line.totalAdjustmentValue).toBe(-200);
    expect(payload.totalAdjustmentValue).toBe(-200);
    expect(payload.totalVarianceQuantity).toBe(-20);
  });

  test('an unknown opening balance omits the totals rather than assuming an empty shelf', () => {
    // The form leaves `openingBalance` undefined when it could not read the
    // stock, which is every document for a caller holding `project-manager`
    // without `system-admin` (echno-backend#666). The old default of 0 made
    // the whole counted quantity look like a surplus, and the header totals
    // were summed from that and shown on the list until the document posted.
    const payload = toPayload(
      submitData({
        items: [{ materialId: 21, countedStock: 370, unitCost: 100 }],
      })
    );
    const line = (payload.lineItems as Array<Record<string, unknown>>)[0];
    expect(line.totalAdjustmentValue).toBeUndefined();
    expect(payload.totalAdjustmentValue).toBeUndefined();
    expect(payload.totalVarianceQuantity).toBeUndefined();
  });

  test('one unreadable line stands the whole document total down', () => {
    // A total summed over the lines it happens to know is the total of a
    // different document, and nothing on the screen would say which lines it
    // covered.
    const payload = toPayload(
      submitData({
        items: [
          {
            materialId: 21,
            openingBalance: 100,
            countedStock: 80,
            unitCost: 10,
          },
          { materialId: 22, countedStock: 5, unitCost: 4 },
        ],
      })
    );
    expect(payload.totalVarianceQuantity).toBeUndefined();
    expect(payload.totalAdjustmentValue).toBeUndefined();
  });

  test('justification falls back to a placeholder when notes are blank', () => {
    const payload = toPayload(submitData({ form: { notes: '' } }));
    expect(payload.justification).toBe('Stock adjustment');
    expect(payload.notes).toBeUndefined();
  });

  test('notes flow into both justification and notes when present', () => {
    const payload = toPayload(submitData({ form: { notes: 'Audit' } }));
    expect(payload.justification).toBe('Audit');
    expect(payload.notes).toBe('Audit');
  });

  test('blank description and unit collapse to undefined; line reason falls back to the form reason', () => {
    const payload = toPayload(
      submitData({
        form: { adjustmentReason: 'audit' },
        items: [
          {
            description: '',
            openingBalance: 5,
            countedStock: 5,
            unit: '',
            unitCost: 1,
            reason: '',
          },
        ],
      })
    );
    const line = (payload.lineItems as Array<Record<string, unknown>>)[0];
    expect(line.description).toBeUndefined();
    expect(line.unit).toBeUndefined();
    expect(line.reason).toBe('audit');
  });

  test('status is always draft', () => {
    expect(toPayload(submitData({})).status).toBe('draft');
  });
});

describe('parseStockAdjustment / parseLineItem', () => {
  test('throws when the id is missing', () => {
    expect(() => parseStockAdjustment({})).toThrow('missing id');
  });

  test('adjustmentNumber falls back to the id and defaults apply', () => {
    const sa = parseStockAdjustment({ id: 7 });
    expect(sa.adjustmentNumber).toBe('7');
    expect(sa.type).toBe('correction');
    expect(sa.status).toBe('draft');
    expect(sa.justification).toBe('');
  });

  test('effectiveDate falls back to the adjustment date', () => {
    const sa = parseStockAdjustment({
      id: 1,
      adjustmentDate: '2026-03-01',
    });
    expect(sa.effectiveDate.getTime()).toBe(sa.adjustmentDate.getTime());
  });

  test('line items are parsed with defaults', () => {
    const item = parseLineItem({ id: 2 });
    expect(item.id).toBe(2);
    expect(item.systemQuantity).toBe(0);
    expect(item.reason).toBe('other');
    expect(item.unit).toBe('');
  });

  test('parses nested line items on an adjustment', () => {
    const sa = parseStockAdjustment({
      id: 1,
      lineItems: [{ id: 5, description: 'Steel' }],
    });
    expect(sa.lineItems).toHaveLength(1);
    expect(sa.lineItems[0].description).toBe('Steel');
  });
});

/**
 * The four approval stamps are user ids, and the backend now resolves each to a
 * name beside it. The parser has to carry the names through untouched, because
 * the screens read the name and never the id, and because the three answers a
 * name can hold all mean different things.
 */
describe('parseStockAdjustment carries the resolved stamp names', () => {
  test('each stamp keeps the name the backend resolved for it', () => {
    const sa = parseStockAdjustment({
      id: 1,
      submittedBy: 12,
      submittedByName: 'Anand Rajashekar',
      approvedBy: 34,
      approvedByName: 'Aneesh Johny',
      rejectedBy: 56,
      rejectedByName: 'Abin Thomas',
      processedBy: 78,
      processedByName: 'Hrishi Kesavan',
    });
    expect(sa.submittedByName).toBe('Anand Rajashekar');
    expect(sa.approvedByName).toBe('Aneesh Johny');
    expect(sa.rejectedByName).toBe('Abin Thomas');
    expect(sa.processedByName).toBe('Hrishi Kesavan');
  });

  // An account holding no name resolves to its email, and one that has since
  // been deleted to the literal `User #<id>`. Both are answers, not absences,
  // and the parser must not reinterpret either.
  test('the email and deleted-account forms pass through unchanged', () => {
    const sa = parseStockAdjustment({
      id: 1,
      submittedBy: 12,
      submittedByName: 'qa-raiser@echno.com',
      approvedBy: 34,
      approvedByName: 'User #34',
    });
    expect(sa.submittedByName).toBe('qa-raiser@echno.com');
    expect(sa.approvedByName).toBe('User #34');
  });

  // The name is absent exactly when its stamp is. That is what keeps "never
  // approved" apart from "the approver's account is gone".
  test('a name is undefined only when its stamp is', () => {
    const sa = parseStockAdjustment({
      id: 1,
      submittedBy: 12,
      submittedByName: 'Anand Rajashekar',
    });
    expect(sa.approvedBy).toBeUndefined();
    expect(sa.approvedByName).toBeUndefined();
    expect(sa.rejectedByName).toBeUndefined();
    expect(sa.processedByName).toBeUndefined();
  });

  // physicalCountBy is an employee id from the creation payload, not a session
  // stamp. Giving it a name from the user directory is the bug this whole
  // change removes, just pointed the other way.
  test('the physical-count employee id gains no user-directory name', () => {
    const sa = parseStockAdjustment({
      id: 1,
      physicalCountBy: 18,
      physicalCountByName: 'Somebody Else',
    });
    expect(sa.physicalCountBy).toBe(18);
    expect(Object.keys(sa)).not.toContain('physicalCountByName');
  });
});

describe('adjustment values that are not recorded', () => {
  test('stay undefined, never 0', () => {
    const adjustment = parseStockAdjustment({
      id: 1,
      totalAdjustmentValue: null,
      lineItems: [{ id: 1, unitValue: null, totalAdjustmentValue: null }],
    });
    expect(adjustment.totalAdjustmentValue).toBeUndefined();
    expect(adjustment.costImpact).toBeUndefined();
    expect(adjustment.lineItems[0]?.unitValue).toBeUndefined();
    expect(adjustment.lineItems[0]?.totalAdjustmentValue).toBeUndefined();
  });
});
