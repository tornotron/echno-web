'use client';

import { OrganizationProvider } from '@/components/providers/organization-provider';
import { AppSidebar } from '@/features/common/components/sidebar';
import { MobileBottomNav } from '@/features/common/components/mobile-bottom-nav';
import { Footer } from '@/components/common/footer';
import { UserMenu } from '@/features/common/components/user-menu';
import { Breadcrumbs } from '@/features/common/components/breadcrumbs';
import {
  SidebarProvider,
  SidebarInset,
  SidebarTrigger,
} from '@/components/shadcn/sidebar';
import { Button } from '@/components/shadcn/button';
import { Settings, Search } from 'lucide-react';
import { OrganizationSelector } from '@/components/common/organization-selector';
import { ThemeToggle } from '@/components/common/theme-toggle';
import { CommandPalette } from '@/features/common/components/command-palette';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useUser } from '@tornotron/echno-core/user/hooks';
import { useOrganizationSummaries } from '@tornotron/echno-core/organization/hooks';
import { useBreadcrumbData } from '@/hooks/use-breadcrumb-data';
import { useChatUnreadCount } from '@/hooks/chat/use-chat-rooms';
import { inspectionListPath } from '@/lib/utils/breadcrumb-utils';
import { Suspense, useEffect } from 'react';
import { routes } from '@/nav';
import { ONBOARDING_PATH } from '@/lib/routes';

interface AppLayoutProps {
  children: React.ReactNode;
  title?: string;
  /** Slot for a floating chat widget — injected from the app layer to keep this component feature-agnostic. */
  floatingChat?: React.ReactNode;
}

function AppLayoutContent({ children, floatingChat }: AppLayoutProps) {
  const router = useRouter();
  const { data: user, isLoading: userLoading } = useUser();
  const { data: organizations, isLoading: organizationsLoading } =
    useOrganizationSummaries();

  // Fetch data for breadcrumbs using custom hook
  const breadcrumbData = useBreadcrumbData();

  const chatUnreadCount = useChatUnreadCount(
    organizations?.find((o) => o.id === user?.defaultOrganizationId)?.id
  );

  // Route a user with zero organization memberships to first-run onboarding.
  // The check is strictly membership-based: a user who belongs to at least one
  // organization is unaffected (the OrganizationProvider selects and persists
  // their default org). We wait for both queries to settle before redirecting
  // so the dashboard never flashes for a genuine no-org user, and only act on a
  // confirmed empty list so a load error does not bounce anyone.
  useEffect(() => {
    if (userLoading || !user || organizationsLoading) return;
    if (organizations && organizations.length === 0) {
      router.replace(ONBOARDING_PATH);
    }
  }, [user, userLoading, organizations, organizationsLoading, router]);

  return (
    <>
      <a
        href="#workspace-content"
        className="focus:bg-primary focus:text-primary-foreground sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:rounded-lg focus:px-4 focus:py-2"
      >
        Skip to content
      </a>
      <AppSidebar
        chatUnreadCount={chatUnreadCount}
        activePathHint={inspectionListPath(breadcrumbData.inspectionCategory)}
      />

      <SidebarInset className="min-w-0">
        <header className="bg-card sticky top-0 z-20 flex h-16 shrink-0 items-center gap-2 px-3 shadow-sm sm:gap-3 sm:px-4 lg:px-6">
          <SidebarTrigger className="hidden size-9 lg:inline-flex" />
          <div className="min-w-0 flex-1">
            <Breadcrumbs
              employee={breadcrumbData.employee}
              project={breadcrumbData.project}
              organizations={breadcrumbData.organizations}
              leaveRequest={breadcrumbData.leaveRequest}
              task={breadcrumbData.task}
              issue={breadcrumbData.issue}
              chatRoom={breadcrumbData.chatRoom}
              vendor={breadcrumbData.vendor}
              material={breadcrumbData.material}
              indent={breadcrumbData.indent}
              storageLocation={breadcrumbData.storageLocation}
              purchaseOrder={breadcrumbData.purchaseOrder}
              labour={breadcrumbData.labour}
              siteTransfer={breadcrumbData.siteTransfer}
              asset={breadcrumbData.asset}
              recordNames={breadcrumbData.recordNames}
              inspectionCategory={breadcrumbData.inspectionCategory}
            />
          </div>
          <div className="flex shrink-0 items-center gap-0.5 sm:gap-1.5">
            <CommandPalette
              trigger={
                <Button
                  variant="ghost"
                  size="icon"
                  className="lg:border-border lg:bg-background lg:shadow-well size-10 lg:w-auto lg:border lg:px-3"
                  aria-label="Search workspace"
                  aria-keyshortcuts="Alt+Space"
                >
                  <Search className="size-[1.125rem]" />
                  <span className="text-muted-foreground hidden lg:inline">
                    Search
                  </span>
                  <kbd className="border-border bg-card text-muted-foreground hidden rounded-sm border px-1.5 py-0.5 font-sans text-[0.6875rem] xl:inline">
                    Alt + Space
                  </kbd>
                </Button>
              }
            />
            <OrganizationSelector />
            <ThemeToggle />
            <Button
              variant="ghost"
              size="icon"
              asChild
              className="hidden size-10 lg:inline-flex"
            >
              <Link href={routes.settings} aria-label="Settings">
                <Settings className="size-[1.125rem]" />
              </Link>
            </Button>
            <UserMenu />
          </div>
        </header>

        {/* Main Content — pb-16 on mobile so content isn't hidden behind bottom nav */}
        <main
          id="workspace-content"
          tabIndex={-1}
          className="bg-background min-w-0 flex-1 p-3 pb-20 sm:p-4 sm:pb-20 lg:p-6"
        >
          {children}
        </main>

        {/* Footer */}
        <Footer />

        {/* Floating Chat — injected via prop to keep this component feature-agnostic */}
        {floatingChat}
      </SidebarInset>

      {/* Mobile bottom navigation — replaces hamburger drawer pattern on small screens */}
      <MobileBottomNav />
    </>
  );
}

export function AppLayout({ children, floatingChat }: AppLayoutProps) {
  return (
    <OrganizationProvider>
      {/*
       * Suspense wraps the full AppLayoutContent (not just children) on
       * purpose: Breadcrumbs and useBreadcrumbData inside the chrome both
       * call useSearchParams, which suspends during prerender. Scoping the
       * boundary tighter breaks the static export of /profile/edit.
       *
       * SidebarProvider sits inside the boundary so both hydrate together.
       * Outside it, the provider switched to the phone layout before the
       * sidebar had hydrated, and the markup no longer matched.
       */}
      <Suspense fallback={null}>
        <SidebarProvider>
          <AppLayoutContent floatingChat={floatingChat}>
            {children}
          </AppLayoutContent>
        </SidebarProvider>
      </Suspense>
    </OrganizationProvider>
  );
}
