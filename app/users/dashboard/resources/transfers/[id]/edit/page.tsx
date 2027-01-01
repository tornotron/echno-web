'use client';

import { use, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { routes } from '@/nav';
import { PageSkeleton } from '@/components/common/page-skeleton';

export default function EditTransferPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();

  useEffect(() => {
    // Site transfers are immutable once created (only status can be updated from the detail page).
    router.replace(routes.resources.transfers.detail(id).href);
  }, [id, router]);

  return <PageSkeleton variant="form" />;
}
