'use client';

import { useSyncExternalStore } from 'react';
import { useTheme } from 'next-themes';
import { Monitor, Moon, Palette, Sun } from 'lucide-react';
import { Button } from '@/components/shadcn/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/shadcn/dropdown-menu';
import { usePalette } from '@/components/providers/theme-provider';
import { PALETTES, resolvePalette } from '@/lib/appearance';
import { cn } from '@/lib/utils';

const unsubscribe = () => {};
const subscribe = () => unsubscribe;
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

const MODES = [
  { id: 'system', label: 'System', icon: Monitor },
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'dark', label: 'Dark', icon: Moon },
] as const;

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const { palette, setPalette } = usePalette();
  const mounted = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot
  );

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="size-10"
          aria-label="Appearance"
        >
          <Palette className="size-[1.125rem]" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} className="w-56">
        <DropdownMenuLabel>Color palette</DropdownMenuLabel>
        <DropdownMenuRadioGroup
          aria-label="Color palette"
          value={palette}
          onValueChange={(value) => setPalette(resolvePalette(value))}
        >
          {PALETTES.map(({ id, label, swatches }) => (
            <DropdownMenuRadioItem key={id} value={id}>
              {label}
              <span
                className="ml-auto flex overflow-hidden rounded-lg shadow-xs"
                aria-hidden="true"
              >
                {swatches.map((swatch) => (
                  <span key={swatch} className={cn('h-5 w-4', swatch)} />
                ))}
              </span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuLabel>Mode</DropdownMenuLabel>
        <DropdownMenuRadioGroup
          aria-label="Mode"
          value={mounted ? theme : undefined}
          onValueChange={setTheme}
        >
          {MODES.map(({ id, label, icon: Icon }) => (
            <DropdownMenuRadioItem key={id} value={id}>
              <Icon aria-hidden="true" />
              {label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
