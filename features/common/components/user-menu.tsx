'use client';

import { useAuthSession } from '@/lib/auth/client';
import { Button } from '@/components/shadcn/button';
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
import { Building, User, LogOut, Settings } from 'lucide-react';
import { routes } from '@/nav';
import { handleSignOut } from '@/lib/auth/auth-utils';
import { useUser } from '@tornotron/echno-core/user/hooks';
import Link from 'next/link';

const onSignOut = () => {
  handleSignOut();
};

export function UserMenu() {
  const { data: session, status } = useAuthSession();
  const { data: user } = useUser({ enabled: status === 'authenticated' });

  if (!session) {
    return null;
  }

  const userName = session.user?.name || 'User';
  const userEmail = session.user?.email || '';
  const userInitial = userName.charAt(0).toUpperCase();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="size-10 p-0"
          aria-label="Account menu"
        >
          <Avatar className="size-8 rounded-lg">
            <AvatarImage src={user?.profilePicture?.file} alt={userName} />
            <AvatarFallback className="bg-deep text-deep-foreground dark:bg-accent dark:text-accent-foreground rounded-lg text-sm font-semibold">
              {userInitial}
            </AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="font-normal">
          <div className="flex flex-col space-y-1">
            <p className="text-sm leading-none font-medium">{userName}</p>
            <p className="text-muted-foreground text-xs leading-none">
              {userEmail}
            </p>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/profile" className="flex cursor-pointer items-center">
            <User className="mr-2 h-4 w-4" />
            <span>Profile</span>
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link
            href={routes.organizations.href}
            className="flex cursor-pointer items-center"
          >
            <Building className="mr-2 h-4 w-4" />
            <span>Organizations</span>
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className="lg:hidden">
          <Link
            href={routes.settings}
            className="flex cursor-pointer items-center"
          >
            <Settings className="mr-2 size-4" />
            <span>Settings</span>
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          className="cursor-pointer"
          onClick={onSignOut}
        >
          <LogOut className="mr-2 h-4 w-4" />
          <span>Sign out</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
