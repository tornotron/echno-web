import { describe, expect, it } from 'bun:test';
import {
  ORGANIZATION_SYNC,
  isOrganizationSync,
  organizationSyncAttempt,
} from './session-organization';

const base = {
  authenticated: true,
  sessionOrganization: '7',
  profileOrganization: '7',
  profileReadAt: 1000,
  lastAttempt: null,
};

describe('isOrganizationSync', () => {
  it('recognises the payload and nothing else', () => {
    expect(isOrganizationSync(ORGANIZATION_SYNC)).toBe(true);
    expect(isOrganizationSync({ activity: true })).toBe(false);
    expect(isOrganizationSync({ organizationSync: 'yes' })).toBe(false);
    expect(isOrganizationSync(null)).toBe(false);
  });
});

describe('organizationSyncAttempt', () => {
  it('asks when "Set as Default" moved the profile away from the session', () => {
    // 14zdkkw16d1: the session kept sending the old organization until the next sign-in.
    expect(organizationSyncAttempt({ ...base, profileOrganization: '8' })).toBe(
      '8@1000'
    );
  });

  it('asks when the session has none but the profile does', () => {
    expect(organizationSyncAttempt({ ...base, sessionOrganization: '' })).toBe(
      '7@1000'
    );
  });

  it('does not ask when they agree', () => {
    expect(organizationSyncAttempt(base)).toBeNull();
  });

  it('asks once per read of the profile, and again after the next read', () => {
    const first = organizationSyncAttempt({
      ...base,
      profileOrganization: '8',
    });
    expect(
      organizationSyncAttempt({
        ...base,
        profileOrganization: '8',
        lastAttempt: first,
      })
    ).toBeNull();
    expect(
      organizationSyncAttempt({
        ...base,
        profileOrganization: '8',
        profileReadAt: 2000,
        lastAttempt: first,
      })
    ).toBe('8@2000');
  });

  it('waits for the session and the profile', () => {
    expect(
      organizationSyncAttempt({
        ...base,
        authenticated: false,
        profileOrganization: '8',
      })
    ).toBeNull();
    expect(
      organizationSyncAttempt({ ...base, profileOrganization: undefined })
    ).toBeNull();
  });
});
