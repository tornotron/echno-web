'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Home,
  UserCheck,
  MessagesSquare,
  FolderKanban,
  LayoutGrid,
} from 'lucide-react';
import { useSidebar } from '@/components/shadcn/sidebar';
import { routes } from '@/nav';

const PRIMARY_TABS = [
  { label: 'Home', href: routes.href, icon: Home },
  { label: 'Attendance', href: routes.attendance.href, icon: UserCheck },
  { label: 'Chat', href: routes.chat.href, icon: MessagesSquare },
  {
    label: 'Projects',
    href: routes.projects.href,
    icon: FolderKanban,
  },
] as const;

function isActive(href: string, pathname: string) {
  if (href === routes.href) return pathname === href;
  return pathname === href || pathname.startsWith(href + '/');
}

export function MobileBottomNav() {
  const pathname = usePathname();
  const { openMobile, toggleSidebar } = useSidebar();

  return (
    <nav
      className="dark on-deep fixed right-0 bottom-0 left-0 z-50 lg:hidden"
      aria-label="Mobile navigation"
    >
      <div className="bg-deep shadow-lg">
        <div className="pb-safe mx-auto flex h-16 max-w-lg items-center justify-around px-2">
          {PRIMARY_TABS.map(({ label, href, icon: Icon }) => {
            const active = isActive(href, pathname);
            return (
              <Link
                key={label}
                href={href}
                className="flex min-w-0 flex-1 flex-col items-center gap-1 py-2 transition-colors duration-150"
                aria-current={active ? 'page' : undefined}
              >
                <div
                  className={`flex h-8 w-12 items-center justify-center rounded-xl transition-all duration-200 ${
                    active ? 'bg-primary shadow-sm' : 'bg-transparent'
                  }`}
                >
                  <Icon
                    className={`h-5 w-5 transition-colors duration-200 ${
                      active
                        ? 'text-primary-foreground'
                        : 'text-muted-foreground'
                    }`}
                    strokeWidth={active ? 2.5 : 1.75}
                  />
                </div>
                <span
                  className={`text-xs leading-none font-medium transition-colors duration-200 ${
                    active ? 'text-foreground' : 'text-muted-foreground'
                  }`}
                >
                  {label}
                </span>
              </Link>
            );
          })}

          {/* More — opens full sidebar */}
          <button
            onClick={toggleSidebar}
            className="flex min-w-0 flex-1 flex-col items-center gap-1 py-2 transition-colors duration-150"
            type="button"
            aria-label="Open full menu"
            aria-expanded={openMobile}
          >
            <div className="active:bg-accent flex h-8 w-8 items-center justify-center rounded-xl bg-transparent transition-all duration-200">
              <LayoutGrid
                className="text-muted-foreground h-5 w-5"
                strokeWidth={1.75}
              />
            </div>
            <span className="text-muted-foreground text-xs leading-none font-medium">
              More
            </span>
          </button>
        </div>
      </div>
    </nav>
  );
}
