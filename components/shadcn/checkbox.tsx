'use client';

import * as React from 'react';

import { Checkbox as BaseCheckbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils/index';
import { MARK_STATES } from './field-styles';

function Checkbox({
  className,
  ...props
}: React.ComponentProps<typeof BaseCheckbox>) {
  return <BaseCheckbox className={cn(MARK_STATES, className)} {...props} />;
}

export { Checkbox };
