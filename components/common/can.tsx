'use client';

import type { ComponentProps, ReactNode } from 'react';
import Link from 'next/link';
import { useCan } from '@/hooks/use-can';
import type { AccessConfig } from '@/nav/access/roles';

export interface CanProps {
  /** The gate of the page or action the children lead to. */
  config: AccessConfig;
  /** Shown to readers the gate refuses, and while their access loads. */
  fallback?: ReactNode;
  children: ReactNode;
}

/**
 * Offers a button, link or menu item only to readers who pass the gate of
 * what it opens, so nobody is led to an "Access Denied" page.
 */
export function Can({ config, fallback = null, children }: CanProps) {
  const { allowed, isLoading } = useCan(config);
  return <>{allowed && !isLoading ? children : fallback}</>;
}

/** Classes that make text read as a link, dropped when it is not one. */
const LINK_LOOK =
  /(^|\s)(dark:)?(hover:\S+|text-blue-\S+|underline\S*|group)(?=\s|$)/g;

export interface GatedLinkProps extends Omit<
  ComponentProps<typeof Link>,
  'href'
> {
  /** The gate of the page the link opens. */
  config: AccessConfig;
  href: string;
}

/**
 * A link to a gated page from text or a card: a reader the gate refuses sees
 * the same content without the link.
 */
export function GatedLink({
  config,
  href,
  className,
  children,
  ...props
}: GatedLinkProps) {
  return (
    <Can
      config={config}
      fallback={
        <span className={className?.replaceAll(LINK_LOOK, '') || undefined}>
          {children}
        </span>
      }
    >
      <Link href={href} className={className} {...props}>
        {children}
      </Link>
    </Can>
  );
}
