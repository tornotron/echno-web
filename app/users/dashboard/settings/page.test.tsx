import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, mock, test } from 'bun:test';

mock.module('next/navigation', () => ({
  useRouter: () => ({ push: mock(() => {}) }),
}));
mock.module('next-themes', () => ({
  useTheme: () => ({ theme: 'light', setTheme: mock(() => {}) }),
}));
mock.module('@tornotron/echno-core/user/hooks', () => ({
  useUser: () => ({
    data: { name: 'Asha', email: 'asha@example.com' },
    isLoading: false,
  }),
}));
mock.module('@/features/billing', () => ({ BillingSettingsCard: () => null }));
mock.module('@/features/vision', () => ({ VisionSettingsCard: () => null }));

const { default: SettingsPage } = await import('./page');

afterEach(cleanup);

describe('SettingsPage', () => {
  test('says preferences are not available and offers no switches', () => {
    const view = render(<SettingsPage />);

    expect(
      view.getByText(
        'Notification and privacy preferences are not available yet'
      )
    ).toBeTruthy();
    expect(view.queryAllByRole('switch')).toHaveLength(0);
  });
});
