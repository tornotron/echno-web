'use client';

import * as React from 'react';

import { Switch as BaseSwitch } from '@/components/ui/switch';
import { cn } from '@/lib/utils/index';

function Switch({
  className,
  ...props
}: React.ComponentProps<typeof BaseSwitch>) {
  return (
    <BaseSwitch
      className={cn(
        'focus-visible:ring-ring/25 shadow-well enabled:hover:data-[state=unchecked]:bg-input/80 cursor-pointer duration-150 motion-reduce:transition-none',
        className
      )}
      {...props}
    />
  );
}

export { Switch };
