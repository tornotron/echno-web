'use client';

import * as React from 'react';

import { RadioGroupItem as BaseRadioGroupItem } from '@/components/ui/radio-group';
import { cn } from '@/lib/utils/index';
import { MARK_STATES } from './field-styles';

export { RadioGroup } from '@/components/ui/radio-group';

function RadioGroupItem({
  className,
  ...props
}: React.ComponentProps<typeof BaseRadioGroupItem>) {
  return (
    <BaseRadioGroupItem
      className={cn(
        MARK_STATES,
        'data-[state=checked]:border-primary',
        className
      )}
      {...props}
    />
  );
}

export { RadioGroupItem };
