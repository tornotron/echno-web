'use client';

import type { ComponentProps } from 'react';

import { Button } from '@/components/shadcn/button';
import { CardHeader } from '@/components/shadcn/card';
import { TableRow as BaseTableRow } from '@/components/ui/table';
import { cn } from '@/lib/utils/index';

export * from '@/components/ui/table';

function Table({
  className,
  scrollClassName,
  stickyFirstColumn,
  ...props
}: ComponentProps<'table'> & {
  scrollClassName?: string;
  stickyFirstColumn?: boolean;
}) {
  return (
    <div
      className={cn(
        'relative w-full min-w-0 overflow-auto',
        'bg-[linear-gradient(to_left,var(--card)_60%,transparent),linear-gradient(to_left,var(--border),transparent)] bg-[size:2rem_100%,0.5rem_100%] [background-attachment:local,scroll] bg-[position:right_center] bg-no-repeat',
        scrollClassName
      )}
      data-slot="table-container"
    >
      <table
        className={cn(
          'w-full caption-bottom text-sm [&_td.text-right]:tabular-nums',
          stickyFirstColumn &&
            '[&_tr>td:first-child]:bg-card [&_tr>th:first-child]:bg-muted [&_tr>td:first-child]:sticky [&_tr>td:first-child]:start-0 [&_tr>td:first-child]:z-1 sm:[&_tr>td:first-child]:static [&_tr>th:first-child]:sticky [&_tr>th:first-child]:start-0 [&_tr>th:first-child]:z-1 sm:[&_tr>th:first-child]:static',
          scrollClassName &&
            '[&>thead]:bg-muted [&>thead]:sticky [&>thead]:top-0 [&>thead]:z-10',
          className
        )}
        data-slot="table"
        {...props}
      />
    </div>
  );
}

function TableRow({
  className,
  ...props
}: ComponentProps<typeof BaseTableRow>) {
  return (
    <BaseTableRow
      className={cn(
        'has-[td_[role=checkbox][aria-checked=true]]:bg-accent/60',
        className
      )}
      {...props}
    />
  );
}

function TableSelectionBar({
  count,
  onClear,
  children,
}: {
  count: number;
  onClear: () => void;
  children?: React.ReactNode;
}) {
  if (count === 0) return null;
  return (
    <caption className="caption-top">
      <div className="bg-muted/40 flex flex-wrap items-center gap-x-3 gap-y-1 border-b px-5 py-2 text-start text-sm">
        <span className="font-medium" aria-live="polite">
          {count} selected
        </span>
        <Button size="sm" variant="ghost" onClick={onClear} type="button">
          Clear
        </Button>
        <span className="text-muted-foreground text-xs">
          Shift-click to select a range
        </span>
        {children}
      </div>
    </caption>
  );
}

export { Table, TableRow, TableSelectionBar };

function ListToolbar({
  className,
  ...props
}: ComponentProps<typeof CardHeader>) {
  return (
    <CardHeader
      {...props}
      className={cn(
        'flex flex-row flex-wrap items-center gap-3 border-b py-3',
        className
      )}
    />
  );
}

function ListFooter({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      {...props}
      className={cn(
        'flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t px-5 py-3',
        className
      )}
    />
  );
}

export { ListFooter, ListToolbar };
