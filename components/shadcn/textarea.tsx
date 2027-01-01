'use client';

import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/lib/utils/index';
import { FIELD_PLACEHOLDER, FIELD_STATES, FIELD_SURFACE } from './field-styles';

// Extended variants — add new ones here, never edit components/ui/textarea.tsx
const textareaVariants = cva(
  'w-full border text-base outline-none disabled:cursor-not-allowed',
  {
    variants: {
      variant: {
        default: cn(
          'flex field-sizing-content min-h-16 px-3 py-2 md:text-sm',
          FIELD_SURFACE,
          FIELD_PLACEHOLDER,
          FIELD_STATES
        ),
        marketing:
          'min-h-[120px] resize-none rounded-sm border-stone-200 bg-stone-50 px-4 py-3 text-sm text-zinc-900 transition-[color,box-shadow] disabled:opacity-50 placeholder:text-zinc-400 focus:border-amber-400 focus:ring-2 focus:ring-amber-400/20 dark:border-white/8 dark:bg-zinc-800 dark:text-white dark:placeholder:text-zinc-600 dark:focus:border-amber-500 dark:focus:ring-amber-500/20',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface TextareaProps
  extends
    React.ComponentProps<'textarea'>,
    VariantProps<typeof textareaVariants> {}

function Textarea({ className, variant, ...props }: TextareaProps) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(textareaVariants({ variant }), className)}
      {...props}
    />
  );
}

export { Textarea, textareaVariants };
