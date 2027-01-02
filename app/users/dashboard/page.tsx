'use client';

import { PageHeader } from '@/components/common/page-header';
import { PageSkeleton } from '@/components/common/page-skeleton';
import { useAuthSession } from '@/lib/auth/client';
import { useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { toast } from '@/lib/styles/toast-styles';
import { useUser } from '@tornotron/echno-core/user/hooks';
import { HomeDashboard } from '@/features/dashboard/components/home-dashboard';

export default function DashboardPage() {
  const { data: session, status } = useAuthSession();
  const router = useRouter();
  const loginToastShown = useRef(false);
  const { data: user } = useUser();
  const displayName =
    user?.name?.split(' ')[0] ?? session?.user?.name?.split(' ')[0];

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/');
    }
  }, [status, router]);

  // Show login success toast if redirected from login
  useEffect(() => {
    if (
      globalThis.window !== undefined &&
      status === 'authenticated' &&
      !loginToastShown.current
    ) {
      const params = new URLSearchParams(globalThis.location.search);
      const loginParam = params.get('login');

      if (loginParam === 'success') {
        loginToastShown.current = true;

        // Show toast after a small delay to ensure component is mounted
        const timer = setTimeout(() => {
          toast.success('Login successful!', {
            description: 'Welcome back to your dashboard.',
          });

          // Clean up URL by removing the login parameter
          const url = new URL(globalThis.location.href);
          url.searchParams.delete('login');
          globalThis.history.replaceState({}, '', url.toString());
        }, 100);

        return () => clearTimeout(timer);
      }
    }
  }, [status]);

  if (status === 'loading') {
    return <PageSkeleton variant="dashboard" />;
  }

  if (!session) {
    return null;
  }

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening';

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title={`Good ${greeting}${displayName ? `, ${displayName}` : ''}`}
        description="Your projects, tasks and team at a glance."
      />

      <HomeDashboard />
    </div>
  );
}
