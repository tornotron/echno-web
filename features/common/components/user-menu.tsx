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
import { Building, User, LogOut } from 'lucide-react';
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
        <Button variant="ghost" className="size-8 rounded-full p-0">
          <Avatar className="size-8">
            <AvatarImage src={user?.profilePicture?.file} alt={userName} />
            <AvatarFallback className="bg-zinc-500 text-sm font-medium text-white">
              {userInitial}
            </AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="font-normal">
          <div className="flex flex-col space-y-1">
            <p className="text-sm leading-none font-medium">{userName}</p>
            <p className="text-xs leading-none text-zinc-500 dark:text-zinc-400">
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
        {/* The header's Organizations button is hidden on phones. */}
        <DropdownMenuItem asChild className="sm:hidden">
          <Link
            href={routes.organizations.href}
            className="flex cursor-pointer items-center"
          >
            <Building className="mr-2 h-4 w-4" />
            <span>Organizations</span>
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="cursor-pointer text-red-600 dark:text-red-400"
          onClick={onSignOut}
        >
          <LogOut className="mr-2 h-4 w-4" />
          <span>Sign Out</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
