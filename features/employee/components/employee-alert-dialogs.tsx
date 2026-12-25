'use client';

import { useState } from 'react';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/shadcn/alert-dialog';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/shadcn/dialog';
import { Button } from '@/components/shadcn/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/shadcn/select';
import { Loader2 } from 'lucide-react';
import type { Employee } from '@tornotron/echno-core/employee/types';

// ---------------------------------------------------------------------------
// Assign / Change Manager Dialog
// ---------------------------------------------------------------------------

interface AssignManagerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  managers: Employee[];
  managersLoading: boolean;
  currentEmployeeId: number;
  defaultManagerId?: number;
  isPending: boolean;
  onConfirm: (managerId: number) => void;
}

export function AssignManagerDialog({
  open,
  onOpenChange,
  managers,
  managersLoading,
  currentEmployeeId,
  defaultManagerId,
  isPending,
  onConfirm,
}: AssignManagerDialogProps) {
  const [selectedManagerId, setSelectedManagerId] = useState(
    defaultManagerId?.toString() ?? ''
  );

  // Adjust state during render when props change (React-idiomatic, no useEffect)
  const [prevOpen, setPrevOpen] = useState(open);
  const [prevDefaultManagerId, setPrevDefaultManagerId] =
    useState(defaultManagerId);
  if (open !== prevOpen || defaultManagerId !== prevDefaultManagerId) {
    setPrevOpen(open);
    setPrevDefaultManagerId(defaultManagerId);
    setSelectedManagerId(defaultManagerId?.toString() ?? '');
  }

  const handleOpenChange = (next: boolean) => {
    if (!next) setSelectedManagerId(defaultManagerId?.toString() ?? '');
    onOpenChange(next);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Assign Manager</DialogTitle>
          <DialogDescription>
            Select a reporting manager for this employee.
          </DialogDescription>
        </DialogHeader>

        <Select value={selectedManagerId} onValueChange={setSelectedManagerId}>
          <SelectTrigger className="w-full">
            <SelectValue
              placeholder={
                managersLoading ? 'Loading managers...' : 'Select a manager'
              }
            />
          </SelectTrigger>
          <SelectContent>
            {managers.length === 0 && !managersLoading && (
              <SelectItem value="none" disabled>
                No managers available
              </SelectItem>
            )}
            {managers.map((manager) => (
              <SelectItem
                key={manager.id}
                value={manager.id?.toString() ?? ''}
                disabled={manager.id === currentEmployeeId}
              >
                {manager.name} — {manager.designation}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={isPending}
          >
            Cancel
          </Button>
          <Button
            disabled={!selectedManagerId || isPending}
            onClick={() => {
              const id = Number.parseInt(selectedManagerId, 10);
              if (!Number.isNaN(id)) onConfirm(id);
            }}
          >
            {isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : null}
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ---------------------------------------------------------------------------
// Save Employee Dialog
// ---------------------------------------------------------------------------

interface SaveEmployeeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  employeeName: string;
  isPending: boolean;
  onConfirm: () => void;
}

export function SaveEmployeeDialog({
  open,
  onOpenChange,
  employeeName,
  isPending,
  onConfirm,
}: SaveEmployeeDialogProps) {
  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (isPending) return;
        onOpenChange(next);
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Save Changes</AlertDialogTitle>
          <AlertDialogDescription>
            Are you sure you want to update{' '}
            <span className="font-medium text-zinc-900 dark:text-zinc-100">
              {employeeName}
            </span>
            ? The changes will be saved immediately.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
          <Button disabled={isPending} onClick={onConfirm}>
            {isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : null}
            Save Changes
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
