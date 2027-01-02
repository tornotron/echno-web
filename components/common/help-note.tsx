'use client';

import type { ReactNode } from 'react';
import { CircleHelp } from 'lucide-react';
import { Button } from '@/components/shadcn/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/shadcn/popover';

/**
 * The detail behind a page, kept out of the way until someone asks: what is
 * counted, what is left out, who may do what. `PageHeader` shows it through
 * its `help` prop.
 */
export function HelpNote({
  subject,
  children,
}: {
  /** What the note is about, read out with the button. */
  subject: string;
  children: ReactNode;
}) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-label={`How ${subject} works`}
          className="text-muted-foreground h-7 gap-1.5 px-2 text-xs"
        >
          <CircleHelp aria-hidden="true" className="h-4 w-4" />
          How this works
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="max-h-80 w-[min(26rem,calc(100vw-2rem))] space-y-2 overflow-y-auto text-sm leading-relaxed"
      >
        {children}
      </PopoverContent>
    </Popover>
  );
}
