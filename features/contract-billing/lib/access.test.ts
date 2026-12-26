import { describe, expect, test } from 'bun:test';
import type { CurrentUserAccess } from '@tornotron/echno-core/access/types';
import { billingPermissions } from './access';

function access(
  grants: Record<string, string[]>,
  projectGrants: Record<number, Record<string, string[]>> = {}
): CurrentUserAccess {
  return {
    organizationId: 1,
    employeeId: 2,
    grants,
    projectGrants,
  } as CurrentUserAccess;
}

describe('billingPermissions', () => {
  test('a grant across the organization counts on every project', () => {
    const held = billingPermissions(
      access({ 'progress-bills:approve': ['ALL'] }),
      7
    );
    expect(held.approve).toBe(true);
    expect(held.certify).toBe(false);
  });

  test('a custom role named anything counts by its permissions', () => {
    const held = billingPermissions(
      access({
        'progress-bills:prepare': ['ALL'],
        'progress-bills:verify': ['ALL'],
      }),
      7
    );
    expect(held).toEqual({
      edit: false,
      prepare: true,
      verify: true,
      certify: false,
      approve: false,
    });
  });

  test('a grant on one project counts on that project only', () => {
    const onSeven = access({}, { 7: { 'progress-bills:certify': ['ALL'] } });
    expect(billingPermissions(onSeven, 7).certify).toBe(true);
    expect(billingPermissions(onSeven, 8).certify).toBe(false);
    expect(billingPermissions(onSeven, null).certify).toBe(false);
  });

  test('nothing is held while the access loads', () => {
    expect(Object.values(billingPermissions(undefined, 7))).toEqual([
      false,
      false,
      false,
      false,
      false,
    ]);
  });
});
