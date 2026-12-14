import { describe, expect, it } from 'bun:test';
import { isNavAccessPending } from './nav-readiness';

const settled = {
  profileLoading: false,
  rolesLoading: false,
  hasEmployee: true,
  accessLoading: false,
};

describe('isNavAccessPending', () => {
  it('holds the navigation while the role is still on its way', () => {
    expect(
      isNavAccessPending({ ...settled, hasEmployee: false, rolesLoading: true })
    ).toBe(true);
    expect(
      isNavAccessPending({
        ...settled,
        hasEmployee: false,
        profileLoading: true,
      })
    ).toBe(true);
  });

  it('holds the navigation while the access matrix is on its way', () => {
    expect(isNavAccessPending({ ...settled, accessLoading: true })).toBe(true);
  });

  it('draws the navigation once role and access are known', () => {
    expect(isNavAccessPending(settled)).toBe(false);
  });

  it('keeps an employee already known while the profile refetches', () => {
    expect(
      isNavAccessPending({
        ...settled,
        profileLoading: true,
        rolesLoading: true,
      })
    ).toBe(false);
  });

  it('draws the navigation for someone with no employee record once the reads settle', () => {
    expect(isNavAccessPending({ ...settled, hasEmployee: false })).toBe(false);
  });
});
