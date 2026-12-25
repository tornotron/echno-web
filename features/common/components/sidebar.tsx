'use client';

import { useMemo, useState } from 'react';
import { useAuthSession } from '@/lib/auth/client';
import { useEmployeeRoles } from '@tornotron/echno-core/employee/hooks';
import { useCurrentUserAccess } from '@tornotron/echno-core/access/hooks';
import { useUser } from '@tornotron/echno-core/user/hooks';
import { isNavAccessPending } from '@/lib/rbac/nav-readiness';
import {
  isAdmin as hasAdminRole,
  isManagerOrAbove as hasManagerRole,
} from '@tornotron/echno-core/employee/types';
import { useAttendancePendingApprovalsCount } from '@tornotron/echno-core/attendance/hooks';
import { usePendingApprovalsCount } from '@tornotron/echno-core/leave/hooks';
import { handleSignOut } from '@/lib/auth/auth-utils';
import { Badge } from '@/components/shadcn/badge';
import {
  getSidebarItems,
  getPermissionsForRole,
  groupBySection,
  isPathActive,
  resolveSidebarAccess,
  type ResolvedNavItem,
  type Role,
} from '@/nav';
import {
  useEnabledModuleIds,
  shouldShowNavSkeleton,
} from '@/hooks/use-enabled-module-ids';
import { ChevronRight, Lock, LogOut } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import Image from 'next/image';
import {
  Sidebar as SidebarPrimitive,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
  useSidebar,
} from '@/components/shadcn/sidebar';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/shadcn/collapsible';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/shadcn/dropdown-menu';
import {
  Avatar,
  AvatarImage,
  AvatarFallback,
} from '@/components/shadcn/avatar';
import { Skeleton } from '@/components/shadcn/skeleton';

// ---------------------------------------------------------------------------
// Role bridge
// ---------------------------------------------------------------------------

/**
 * Collapse the backend's ~48 `OrgRole` values into the coarse tier that
 * `nav/access` evaluates (`admin | manager | employee`).
 *
 * The nav AccessConfig constants (ADMIN_ONLY, MANAGER_AND_ABOVE) are written
 * in terms of tiers, while `Employee.orgRoles` carries job-family roles like
 * SYSTEM_ADMIN or SITE_MANAGER. Without this mapping the two vocabularies
 * never intersect and every gated item reads as locked.
 */
function toNavRole(orgRoles: string[]): Role {
  if (hasAdminRole(orgRoles)) return 'admin';
  if (hasManagerRole(orgRoles)) return 'manager';
  return 'employee';
}

// ---------------------------------------------------------------------------
// Active-path resolution
// ---------------------------------------------------------------------------

/**
 * The paths the sidebar actually draws: top-level entries and their direct
 * children. Deeper routes (the Leave Dashboard's own pages, say) have no row
 * of their own, so they must resolve to the row that contains them; matching
 * against them picked a path no row carried and nothing lit up.
 */
function collectPaths(items: ResolvedNavItem[]): string[] {
  return items.flatMap((item) => [
    item.path,
    ...item.children.map((child) => child.path),
  ]);
}

/**
 * The single most specific drawn nav path matching the current URL.
 * Longest match wins, so /…/chat never lights up Home as well.
 */
function findActivePath(
  items: ResolvedNavItem[],
  pathname: string
): string | undefined {
  return collectPaths(items)
    .filter((path) => isPathActive(path, pathname))
    .toSorted((a, b) => b.length - a.length)[0];
}

// ---------------------------------------------------------------------------
// Sidebar
// ---------------------------------------------------------------------------

interface AppSidebarProps {
  /** Total unread chat messages across all rooms, injected by the app layer. */
  chatUnreadCount?: number;
  /**
   * The list the current record belongs to, when the URL alone cannot say
   * (an inspection's URL carries no QA/QC or Safety). Takes precedence over
   * the pathname when it matches a drawn entry.
   */
  activePathHint?: string;
}

/** Rows the nav shows while the enabled-module set is still loading. */
const SKELETON_ROWS = [0, 1, 2, 3, 4, 5, 6, 7] as const;

export function AppSidebar({
  chatUnreadCount = 0,
  activePathHint,
}: AppSidebarProps) {
  const { data: session } = useAuthSession();
  const pathname = usePathname();
  const router = useRouter();
  const { state } = useSidebar();

  const { orgRoles, employee, isLoading: rolesLoading } = useEmployeeRoles();
  const { isLoading: profileLoading } = useUser();

  // Pending leave approvals drive a badge, and only managers/admins can approve.
  const canApproveLeaves = hasManagerRole(orgRoles as string[]);
  const { data: leavePendingCount } = usePendingApprovalsCount(
    canApproveLeaves ? employee?.id || 0 : 0
  );

  // The away-from-site attendance queue is asked for unconditionally, and the
  // role gate above is deliberately not repeated here. That queue is served
  // from the session and routes a held day to the named approver, who is very
  // often a site supervisor or a foreman holding none of the management roles.
  // Gating the count on the manager cohort would leave exactly those people
  // with a silent sidebar over a queue waiting on them. The endpoint answers
  // 0 for anyone with nothing, and renderBadge draws nothing on a 0.
  const { data: attendancePendingCount } = useAttendancePendingApprovalsCount();

  /** Badge counts keyed by nav route id. */
  const badges = useMemo<Record<string, number | undefined>>(
    () => ({
      chat: chatUnreadCount,
      'workforce-leaves': leavePendingCount,
      'attendance-approvals': attendancePendingCount,
    }),
    [chatUnreadCount, leavePendingCount, attendancePendingCount]
  );

  const { moduleIds: enabledModules, isLoading: modulesLoading } =
    useEnabledModuleIds();
  const { access, isLoading: accessLoading } = useCurrentUserAccess();

  // Skeleton rows until the modules, the role and the access are all known, so
  // no entry is drawn locked and then unlocked a moment later.
  const navPending =
    shouldShowNavSkeleton({
      isLoading: modulesLoading,
      moduleIds: enabledModules,
    }) ||
    isNavAccessPending({
      profileLoading,
      rolesLoading,
      hasEmployee: employee !== undefined,
      accessLoading,
    });

  const sections = useMemo(() => {
    const role = toNavRole(orgRoles as string[]);
    const items = resolveSidebarAccess(getSidebarItems(), {
      role,
      // Passed alongside the collapsed tier so entries gated on a specific
      // backend role (allowOrgRoles, e.g. the store documents) can resolve.
      orgRoles,
      // The caller's access on the matrix, for entries gated on one of its
      // permissions (matrixPermission, e.g. the asset forms).
      access,
      permissions: getPermissionsForRole(role),
      isAuthenticated: true,
      enabledModules,
    });
    return groupBySection(items);
  }, [orgRoles, access, enabledModules]);

  const activePath = useMemo(() => {
    const items = sections.flatMap((g) => g.items);
    return (
      (activePathHint && findActivePath(items, activePathHint)) ||
      findActivePath(items, pathname)
    );
  }, [sections, pathname, activePathHint]);

  // Groups the user has open. The group holding the current page is opened
  // whenever the page moves into it, and stays as the user leaves it after,
  // so a detail page never folds away the menu the user came from.
  const activeGroupId = sections
    .flatMap((g) => g.items)
    .find(
      (item) =>
        item.children.length > 0 &&
        (item.path === activePath ||
          item.children.some((c) => c.path === activePath))
    )?.id;
  const [openGroups, setOpenGroups] = useState<ReadonlySet<string>>(
    () => new Set()
  );
  const [openedFor, setOpenedFor] = useState<string | undefined>();
  if (activeGroupId !== openedFor) {
    setOpenedFor(activeGroupId);
    if (activeGroupId && !openGroups.has(activeGroupId)) {
      setOpenGroups(new Set([...openGroups, activeGroupId]));
    }
  }
  function toggleGroup(id: string, open: boolean) {
    setOpenGroups((prev) => {
      const next = new Set(prev);
      if (open) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  // Only show sidebar for authenticated users
  if (!session) {
    return null;
  }

  function renderBadge(id: string, className: string) {
    const count = badges[id];
    if (!count || count <= 0) return null;
    return (
      <Badge variant="destructive" className={className}>
        {count > 99 ? '99+' : count}
      </Badge>
    );
  }

  function tooltipFor(item: ResolvedNavItem) {
    if (item.locked) return `${item.label} (Locked)`;
    const count = badges[item.id];
    if (count && count > 0) return `${item.label} (${count})`;
    return item.label;
  }

  function renderItem(item: ResolvedNavItem) {
    const Icon = item.icon;
    const hasChildren = item.children.length > 0;
    // A group is lit when one of its rows is, and also when the page is the
    // group's own (an overview such as Finance or Inspections) or a record
    // under it that no row names (an open attendance record).
    const childActive =
      item.path === activePath ||
      item.children.some((c) => c.path === activePath);

    // ── Locked ──────────────────────────────────────────────────────────────
    if (item.locked) {
      return (
        <SidebarMenuItem key={item.id}>
          <SidebarMenuButton
            tooltip={tooltipFor(item)}
            className="cursor-not-allowed opacity-60"
            disabled
          >
            {Icon && <Icon className="text-zinc-400" />}
            <span className="text-zinc-500">{item.label}</span>
            {state !== 'collapsed' && (
              <Lock className="ml-auto h-3 w-3 text-zinc-400" />
            )}
          </SidebarMenuButton>
        </SidebarMenuItem>
      );
    }

    // ── Leaf ────────────────────────────────────────────────────────────────
    if (!hasChildren) {
      return (
        <SidebarMenuItem key={item.id}>
          <SidebarMenuButton
            asChild
            isActive={item.path === activePath}
            tooltip={tooltipFor(item)}
          >
            <Link href={item.path} className="relative">
              {Icon && <Icon />}
              <span>{item.label}</span>
              {renderBadge(item.id, 'ml-auto h-5 min-w-5 px-1 text-xs')}
            </Link>
          </SidebarMenuButton>
        </SidebarMenuItem>
      );
    }

    // ── Parent, collapsed rail → flyout dropdown ────────────────────────────
    if (state === 'collapsed') {
      return (
        <SidebarMenuItem key={item.id}>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <SidebarMenuButton
                tooltip={{ children: tooltipFor(item), side: 'right' }}
                isActive={childActive}
                className="relative"
              >
                {Icon && <Icon />}
                <span>{item.label}</span>
              </SidebarMenuButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent side="right" align="start" className="w-52">
              <DropdownMenuLabel>{item.label}</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {item.children.map((child) => {
                const ChildIcon = child.icon;
                return (
                  <DropdownMenuItem
                    key={child.id}
                    className="flex cursor-pointer items-center gap-2"
                    onSelect={() => router.push(child.path)}
                  >
                    {ChildIcon && <ChildIcon className="h-4 w-4" />}
                    <span>{child.label}</span>
                    {renderBadge(child.id, 'ml-auto h-5 min-w-5 px-1 text-xs')}
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarMenuItem>
      );
    }

    // ── Parent, expanded → collapsible group ────────────────────────────────
    return (
      <Collapsible
        key={item.id}
        open={openGroups.has(item.id)}
        onOpenChange={(open) => toggleGroup(item.id, open)}
        className="group/collapsible"
      >
        <SidebarMenuItem>
          <CollapsibleTrigger asChild>
            <SidebarMenuButton tooltip={item.label} isActive={childActive}>
              {Icon && <Icon />}
              <span>{item.label}</span>
              {renderBadge(item.id, 'mr-2 ml-auto h-5 min-w-5 px-1 text-xs')}
              <ChevronRight className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
            </SidebarMenuButton>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <SidebarMenuSub>
              {item.children.map((child) => {
                const ChildIcon = child.icon;
                return (
                  <SidebarMenuSubItem key={child.id}>
                    <SidebarMenuSubButton
                      asChild
                      isActive={child.path === activePath}
                    >
                      <Link href={child.path}>
                        {ChildIcon && <ChildIcon />}
                        <span>{child.label}</span>
                        {renderBadge(
                          child.id,
                          'ml-auto h-5 min-w-5 px-1 text-xs'
                        )}
                      </Link>
                    </SidebarMenuSubButton>
                  </SidebarMenuSubItem>
                );
              })}
            </SidebarMenuSub>
          </CollapsibleContent>
        </SidebarMenuItem>
      </Collapsible>
    );
  }

  const userName = session.user?.name || 'User';
  const initials =
    userName
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((n) => n[0].toUpperCase())
      .join('') || 'U';

  return (
    <SidebarPrimitive collapsible="icon">
      <SidebarHeader>
        {/* Expanded state */}
        <div className="flex items-center gap-2 px-2 py-1 group-data-[collapsible=icon]:hidden">
          <div className="flex items-center gap-2">
            <Image
              src="/echno-logo.svg"
              alt="Echno Logo"
              width={110}
              height={43}
              priority
              style={{ width: '110px', height: 'auto' }}
              className="dark:invert"
            />
          </div>
        </div>
        {/* Collapsed state - centered bigger logo */}
        <div className="relative hidden items-center justify-center py-1 group-data-[collapsible=icon]:flex">
          <Image
            src="/echno-mark.svg"
            alt="Echno Logo"
            width={40}
            height={40}
            style={{ width: 'auto', height: 'auto' }}
            className="dark:invert"
          />
        </div>
      </SidebarHeader>

      <SidebarContent>
        {navPending && (
          <SidebarGroup data-testid="sidebar-skeleton" aria-busy="true">
            <SidebarGroupContent>
              <SidebarMenu>
                {SKELETON_ROWS.map((row) => (
                  <SidebarMenuItem key={row}>
                    <div className="flex h-8 items-center gap-2 px-2">
                      <Skeleton className="h-4 w-4 rounded-sm" />
                      <Skeleton className="h-4 flex-1 group-data-[collapsible=icon]:hidden" />
                    </div>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
        {!navPending &&
          sections.map((group) => (
            <SidebarGroup key={group.section.id}>
              <SidebarGroupLabel>{group.section.label}</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {group.items.map((item) => renderItem(item))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ))}
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton
                  size="lg"
                  className="data-[state=open]:bg-sidebar-accent group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-0!"
                >
                  <Avatar className="size-8 shrink-0">
                    <AvatarImage
                      src={employee?.profilePicture?.file}
                      alt={userName}
                    />
                    <AvatarFallback className="bg-zinc-500 text-xs font-semibold text-white">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 overflow-hidden text-left group-data-[collapsible=icon]:hidden">
                    <p className="truncate text-sm font-semibold">{userName}</p>
                    <p className="truncate text-xs opacity-50">
                      {session.user?.email || ''}
                    </p>
                  </div>
                  <ChevronRight className="ml-auto size-4 shrink-0 opacity-50 group-data-[collapsible=icon]:hidden" />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                side="right"
                align="end"
                sideOffset={8}
                className="min-w-56"
              >
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col gap-0.5">
                    <span className="truncate text-sm font-medium">
                      {userName}
                    </span>
                    <span className="text-muted-foreground truncate text-xs">
                      {session.user?.email || ''}
                    </span>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant="destructive"
                  onSelect={() => handleSignOut()}
                >
                  <LogOut className="size-4" />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>

      <SidebarRail />
    </SidebarPrimitive>
  );
}
