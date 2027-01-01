import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  mock,
  test,
} from 'bun:test';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import * as realNavAccess from '@/features/common/hooks/use-nav-access';
import * as realAttendanceHooks from '@tornotron/echno-core/attendance/hooks';
import * as realLeaveHooks from '@tornotron/echno-core/leave/hooks';
import * as realAuthClient from '@/lib/auth/client';
import * as realLink from 'next/link';
import * as realNavigation from 'next/navigation';
import type { ComponentProps } from 'react';
import { SidebarProvider, SidebarTrigger } from '@/components/shadcn/sidebar';

// Copied before mocking, so afterAll can put the real modules back for the
// files that run after this one.
const originals = {
  navAccess: { ...realNavAccess },
  attendance: { ...realAttendanceHooks },
  leave: { ...realLeaveHooks },
  auth: { ...realAuthClient },
  link: { ...realLink },
  navigation: { ...realNavigation },
};

let pathname = '/users/dashboard';
mock.module('next/navigation', () => ({
  ...originals.navigation,
  usePathname: () => pathname,
  useRouter: () => ({ push: () => {} }),
}));

// Other files stub next/link with a bare anchor, and the stub outlives them.
// These tests need the click handler and data attributes passed through.
mock.module('next/link', () => ({
  default: ({ onClick, ...props }: ComponentProps<'a'>) => (
    <a
      {...props}
      onClick={(event) => {
        event.preventDefault();
        onClick?.(event);
      }}
    />
  ),
}));

const context = {
  role: 'manager' as const,
  isAuthenticated: true,
};
mock.module('@/features/common/hooks/use-nav-access', () => ({
  useNavAccess: () => ({
    context,
    pending: false,
    orgRoles: [],
    employee: undefined,
  }),
}));
mock.module('@tornotron/echno-core/attendance/hooks', () => ({
  ...originals.attendance,
  useAttendancePendingApprovalsCount: () => ({ data: 0 }),
}));
mock.module('@tornotron/echno-core/leave/hooks', () => ({
  ...originals.leave,
  usePendingApprovalsCount: () => ({ data: 0 }),
}));
mock.module('@/lib/auth/client', () => ({
  ...originals.auth,
  useAuthSession: () => ({ data: { user: { name: 'Asha' } } }),
}));

const { AppSidebar } = await import('./sidebar');

const width = globalThis.innerWidth;
const setWidth = (value: number) =>
  Object.defineProperty(globalThis, 'innerWidth', {
    value,
    configurable: true,
  });

const originalUrl = globalThis.location.href;
const domWindow = globalThis as unknown as import('happy-dom').Window;
beforeAll(() => {
  domWindow.happyDOM.setURL('http://localhost/');
  setWidth(500);
});
afterEach(cleanup);
afterAll(() => {
  setWidth(width);
  domWindow.happyDOM.setURL(originalUrl);
  mock.module('next/navigation', () => originals.navigation);
  mock.module(
    '@/features/common/hooks/use-nav-access',
    () => originals.navAccess
  );
  mock.module(
    '@tornotron/echno-core/attendance/hooks',
    () => originals.attendance
  );
  mock.module('@tornotron/echno-core/leave/hooks', () => originals.leave);
  mock.module('@/lib/auth/client', () => originals.auth);
  mock.module('next/link', () => originals.link);
});

/** The sidebar on a phone, with its drawer opened. */
async function openDrawer() {
  const view = render(
    <SidebarProvider>
      <SidebarTrigger />
      <AppSidebar />
    </SidebarProvider>
  );
  fireEvent.click(view.getByText('Toggle Sidebar'));
  await view.findByText('My Attendance');
  return view;
}

const link = (href: string) =>
  document.querySelector<HTMLAnchorElement>(`a[data-active][href="${href}"]`);

describe('the drawer on a phone', () => {
  test('closes when a top-level page is chosen, even the open one', async () => {
    pathname = '/users/dashboard';
    const view = await openDrawer();

    fireEvent.click(link('/users/dashboard')!);

    await waitFor(() => expect(view.queryByText('My Attendance')).toBeNull());
  });

  test('closes when a sub-page is chosen', async () => {
    pathname = '/users/dashboard';
    const view = await openDrawer();
    fireEvent.click(view.getByText('My Attendance'));

    fireEvent.click(link('/users/dashboard/attendance/mark')!);

    await waitFor(() => expect(view.queryByText('My Attendance')).toBeNull());
  });
});

const overview = () => link('/users/dashboard/attendance')!;

describe('overview rows', () => {
  test('the overview is lit on its own page', async () => {
    pathname = '/users/dashboard/attendance';
    await openDrawer();

    expect(overview().textContent).toContain('Overview');
    expect(overview().dataset.active).toBe('true');
  });

  test('a sub-page lights its own row only', async () => {
    pathname = '/users/dashboard/attendance/mark';
    await openDrawer();

    expect(overview().dataset.active).toBe('false');
    expect(link('/users/dashboard/attendance/mark')!.dataset.active).toBe(
      'true'
    );
  });

  test('a record with no row does not light the overview', async () => {
    pathname = '/users/dashboard/attendance/42';
    await openDrawer();

    expect(overview().dataset.active).toBe('false');
  });
});
