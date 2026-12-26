/** Deleting an asset asks first and then calls the delete endpoint. */
import { afterEach, describe, expect, mock, test } from 'bun:test';
import { createElement } from 'react';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import * as realNavigation from 'next/navigation';
import * as realAssetHooks from '@/hooks/assets';
import * as realAssetComponents from '@/features/assets/components';
import {
  assetConditionLabels,
  assetStatusLabels,
  assetTypeLabels,
} from '@/types/resource';

const pushed: string[] = [];
const deleted: number[] = [];

mock.module('next/navigation', () => ({
  ...realNavigation,
  useParams: () => ({ id: '12' }),
  useRouter: () => ({
    push: (href: string) => pushed.push(href),
    replace: () => {},
  }),
}));
mock.module('@/hooks/use-can', () => ({
  useCan: () => ({ allowed: true, isLoading: false }),
}));
mock.module('@/features/assets/components', () => ({
  ...realAssetComponents,
  AssetMovementHistory: () => null,
}));
mock.module('@/hooks/assets', () => ({
  ...realAssetHooks,
  useAsset: () => ({
    data: {
      id: 12,
      assetId: 'AST-12',
      name: 'Tower crane',
      type: Object.keys(assetTypeLabels)[0],
      status: Object.keys(assetStatusLabels)[0],
      condition: Object.keys(assetConditionLabels)[0],
      category: 'Lifting',
      location: { name: 'Yard', address: '' },
      purchaseDate: new Date('2025-01-01'),
      depreciationRate: 10,
    },
  }),
  useDeleteAsset: () => ({
    mutateAsync: async (id: number) => {
      deleted.push(id);
    },
    isPending: false,
  }),
}));

const { default: AssetDetailPage } = await import('./page');

afterEach(cleanup);

describe('asset detail page', () => {
  test('deletes through the API only after the confirm', async () => {
    const view = render(
      createElement(
        QueryClientProvider,
        { client: new QueryClient() },
        createElement(AssetDetailPage)
      )
    );

    fireEvent.click(view.getByRole('button', { name: /delete/i }));
    expect(deleted).toEqual([]);

    const confirm = view.getAllByRole('button', { name: /^delete$/i }).at(-1)!;
    fireEvent.click(confirm);

    await waitFor(() => expect(deleted).toEqual([12]));
    await waitFor(() => expect(pushed.length).toBe(1));
  });
});
