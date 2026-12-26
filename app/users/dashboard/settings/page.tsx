'use client';

import { PageSkeleton } from '@/components/common/page-skeleton';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTheme } from 'next-themes';
import { useUser } from '@tornotron/echno-core/user/hooks';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/shadcn/card';
import { Button } from '@/components/shadcn/button';
import { Label } from '@/components/shadcn/label';
import { User as UserIcon, Moon, Sun, Bell, AlertTriangle } from 'lucide-react';
import { BillingSettingsCard } from '@/features/billing';
import { VisionSettingsCard } from '@/features/vision';
import { toast } from '@/lib/styles/toast-styles';

export default function SettingsPage() {
  const router = useRouter();
  const { data: user, isLoading: isUserLoading } = useUser();
  const { theme, setTheme } = useTheme();
  const [mounted] = useState(globalThis.window !== undefined);

  const handleThemeChange = (newTheme: string) => {
    setTheme(newTheme);
    toast.success('Theme Updated', {
      description: `Switched to ${newTheme} mode`,
    });
  };

  if (isUserLoading) {
    return <PageSkeleton variant="form" label="Loading settings" />;
  }

  if (!user) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-center">
          <p className="text-red-500">User not found</p>
          <p className="text-sm text-zinc-600">Please log in again</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">
          Manage your account settings and preferences
        </p>
      </div>

      {/* Profile Section */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <UserIcon className="h-5 w-5" />
            <CardTitle>Profile</CardTitle>
          </div>
          <CardDescription>
            Manage your profile information and personal details
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between rounded-lg border p-4">
            <div className="space-y-1">
              <p className="font-medium">{user.name}</p>
              <p className="text-muted-foreground text-sm">{user.email}</p>
            </div>
            <Button variant="outline" onClick={() => router.push('/profile')}>
              Edit Profile
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Billing Section (system admins only) */}
      <BillingSettingsCard />

      {/* Computer vision (vision module, system admins only) */}
      <VisionSettingsCard />

      {/* Appearance Section */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            {mounted && theme === 'dark' ? (
              <Moon className="h-5 w-5" />
            ) : (
              <Sun className="h-5 w-5" />
            )}
            <CardTitle>Appearance</CardTitle>
          </div>
          <CardDescription>
            Customize how the application looks on your device
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-4">
            <Label>Theme</Label>
            <div className="grid grid-cols-3 gap-3">
              <Button
                variant={theme === 'light' ? 'default' : 'outline'}
                className="w-full"
                onClick={() => handleThemeChange('light')}
                disabled={!mounted}
              >
                <Sun className="mr-2 h-4 w-4" />
                Light
              </Button>
              <Button
                variant={theme === 'dark' ? 'default' : 'outline'}
                className="w-full"
                onClick={() => handleThemeChange('dark')}
                disabled={!mounted}
              >
                <Moon className="mr-2 h-4 w-4" />
                Dark
              </Button>
              <Button
                variant={theme === 'system' ? 'default' : 'outline'}
                className="w-full"
                onClick={() => handleThemeChange('system')}
                disabled={!mounted}
              >
                System
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Notification and privacy preferences have no backend yet */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Bell className="h-5 w-5" />
            <CardTitle>Notifications and Privacy</CardTitle>
          </div>
          <CardDescription>
            Notification and privacy preferences are not available yet
          </CardDescription>
        </CardHeader>
      </Card>

      {/* Danger Zone */}
      <Card className="border-red-200 dark:border-red-900">
        <CardHeader>
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-red-500" />
            <CardTitle className="text-red-500">Danger Zone</CardTitle>
          </div>
          <CardDescription>
            Irreversible actions that affect your account
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between rounded-lg border border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950/20">
            <div className="space-y-1">
              <p className="font-medium text-red-600 dark:text-red-400">
                Delete Account
              </p>
              <p className="text-sm text-red-600/80 dark:text-red-400/80">
                Permanently delete your account and all associated data
              </p>
            </div>
            <Button
              variant="destructive"
              onClick={() => {
                toast.error('Feature Not Available', {
                  description:
                    'Account deletion is currently not available. Please contact support.',
                });
              }}
            >
              Delete Account
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
