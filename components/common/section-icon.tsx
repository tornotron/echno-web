'use client';

import { usePathname } from 'next/navigation';
import { LayoutDashboard, type LucideIcon } from 'lucide-react';

import { navByPath } from '@/nav';

/**
 * The icon of the sidebar entry a page belongs to, drawn on a tile.
 *
 * A page without an icon of its own, such as a record or a form, takes the
 * icon of the nearest page above it, so the header always matches the sidebar.
 */
export function SectionIcon() {
  const pathname = usePathname() ?? '';
  let Icon: LucideIcon | undefined;
  for (
    let path = pathname;
    path && !Icon;
    path = path.slice(0, path.lastIndexOf('/'))
  ) {
    Icon = navByPath[path]?.icon;
  }
  Icon ??= LayoutDashboard;

  return (
    <span
      aria-hidden="true"
      className="bg-deep text-signal hidden size-11 shrink-0 place-items-center rounded-lg shadow-sm sm:grid"
    >
      <Icon className="size-5" />
    </span>
  );
}
