/**
 * A self check-in names no shift. The server takes the employee's own, else the
 * default in the attendance settings, and refuses when there is neither. The
 * dialog used to send the organization's first shift, or the id 1, which stopped
 * the default from ever being reached.
 */
import { afterEach, describe, expect, mock, test } from 'bun:test';
import { createElement } from 'react';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import * as realAttendanceHooks from '@tornotron/echno-core/attendance/hooks';
import * as realProjectHooks from '@tornotron/echno-core/project/hooks';
import * as realSettingsHooks from '@tornotron/echno-core/attendance-settings/hooks';

const checkIn = mock(async (_req: unknown) => ({
  employeeId: 7,
  date: new Date(),
}));

Object.defineProperty(globalThis.navigator, 'geolocation', {
  configurable: true,
  value: {
    getCurrentPosition: (ok: (pos: unknown) => void) =>
      ok({
        coords: {
          latitude: 13.082_75,
          longitude: 80.270_75,
          accuracy: 8,
          altitude: null,
        },
      }),
  },
});
Object.defineProperty(globalThis.navigator, 'permissions', {
  configurable: true,
  value: { query: async () => ({ state: 'granted' }) },
});

mock.module('@tornotron/echno-core/project/hooks', () => ({
  ...realProjectHooks,
  useProjectsByEmployee: () => ({
    data: [{ id: 3, projectName: 'Riverside Tower' }],
    isPending: false,
  }),
}));

mock.module('@tornotron/echno-core/attendance-settings/hooks', () => ({
  ...realSettingsHooks,
  useOrgSettings: () => ({ data: undefined }),
  useProjectSettings: () => ({
    data: {
      checkInOutCycles: 2,
      geolocationRequired: false,
      geofenceRadiusMeters: 100,
      photoRequiredOnCheckIn: false,
      photoRequiredOnCheckOut: false,
    },
    isError: false,
  }),
}));

mock.module('@tornotron/echno-core/attendance/hooks', () => ({
  ...realAttendanceHooks,
  useCheckIn: () => ({ mutateAsync: checkIn, isPending: false }),
  useRecordClockEvent: () => ({
    mutateAsync: async () => ({}),
    isPending: false,
  }),
}));

mock.module('@/lib/styles/toast-styles', () => ({
  toast: { success: () => {}, warning: () => {}, error: () => {} },
}));

const { default: MarkAttendanceDialog } =
  await import('./mark-attendance-dialog');

afterEach(() => {
  cleanup();
  checkIn.mockClear();
});

describe('a self check-in', () => {
  test('sends no shift, so the server applies its own rule', async () => {
    render(
      createElement(
        QueryClientProvider,
        { client: new QueryClient() },
        createElement(MarkAttendanceDialog, {
          employeeId: 7,
          onClose: () => {},
        })
      )
    );

    const submit = await waitFor(() => {
      const button = [...document.querySelectorAll('button')].find(
        (b) => /clock.?in/i.test(b.textContent ?? '') && !b.disabled
      );
      expect(button).toBeDefined();
      return button!;
    });
    fireEvent.click(submit);

    await waitFor(() => expect(checkIn).toHaveBeenCalledTimes(1));
    expect(checkIn.mock.calls[0]?.[0]).toMatchObject({
      employeeId: 7,
      projectId: 3,
    });
    expect(checkIn.mock.calls[0]?.[0]).not.toHaveProperty('shiftTimingId');
  });
});
