'use client';

import { useState } from 'react';
import { FileSpreadsheet, Loader2 } from 'lucide-react';
import { getErrorMessage, getErrorTitle } from '@tornotron/echno-core';
import {
  WbsImportAction,
  type WbsImportPreview,
} from '@tornotron/echno-core/wbs/types';
import {
  useImportWbs,
  usePreviewWbsImport,
} from '@tornotron/echno-core/wbs/hooks';
import { Badge } from '@/components/shadcn/badge';
import { Button } from '@/components/shadcn/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/shadcn/dialog';
import { Input } from '@/components/shadcn/input';
import { Label } from '@/components/shadcn/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/shadcn/table';
import { toast } from '@/lib/styles/toast-styles';
import { formatInr } from '../lib/money';

/** The columns the backend reads, in the order of the sheet shared on ClickUp. */
export const WBS_IMPORT_COLUMNS = [
  'WBS code',
  'Level',
  'Element',
  'Package',
  'Done by',
  'Schedule ID',
  'Budget (Rs)',
] as const;

const ACTION_LABELS: Record<WbsImportAction, string> = {
  [WbsImportAction.CREATE]: 'New',
  [WbsImportAction.UPDATE]: 'Update',
  [WbsImportAction.UNCHANGED]: 'No change',
};

interface WbsImportDialogProps {
  projectId: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Imports a client's WBS from an Excel sheet. The sheet is read on the
 * server and shown row by row, with what each row will do and what is wrong
 * with it, before anything is written. The import button stays off until
 * the sheet has no problems, since a sheet with any problem is refused whole.
 */
export function WbsImportDialog({
  projectId,
  open,
  onOpenChange,
}: WbsImportDialogProps) {
  const previewImport = usePreviewWbsImport();
  const importWbs = useImportWbs();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<WbsImportPreview | null>(null);

  const choose = (chosen: File | null) => {
    setFile(chosen);
    setPreview(null);
    if (!chosen) return;
    previewImport.mutate(
      { projectId, file: chosen },
      {
        onSuccess: setPreview,
        onError: (error) =>
          toast.error(getErrorTitle(error, 'Could not read the sheet'), {
            description: getErrorMessage(error),
          }),
      }
    );
  };

  const runImport = () => {
    if (!file) return;
    importWbs.mutate(
      { projectId, file },
      {
        onSuccess: (result) => {
          toast.success('WBS imported', {
            description: `${result.createCount} added, ${result.updateCount} updated, ${result.unchangedCount} unchanged.`,
          });
          onOpenChange(false);
        },
        onError: (error) =>
          toast.error(getErrorTitle(error, 'Could not import the WBS'), {
            description: getErrorMessage(error),
          }),
      }
    );
  };

  const writes = preview ? preview.createCount + preview.updateCount : 0;
  const canImport = preview !== null && preview.errorCount === 0 && writes > 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-5xl">
        <DialogHeader>
          <DialogTitle>Import WBS from Excel</DialogTitle>
          <DialogDescription>
            Use an .xlsx file with a header row. WBS code and Element are
            required; Level, Package, Done by, Schedule ID and Budget are read
            when present. A row whose WBS code is already in the project updates
            it; an empty cell leaves the saved value as it is. Nothing is
            deleted, so importing the same sheet again changes nothing.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-1.5">
          <Label htmlFor="wbs-import-file">Excel file</Label>
          <Input
            id="wbs-import-file"
            type="file"
            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            onChange={(e) => choose(e.target.files?.[0] ?? null)}
          />
          <p className="text-muted-foreground text-xs">
            Columns: {WBS_IMPORT_COLUMNS.join(', ')}. A code such as 1.2.3 goes
            under 1.2.
          </p>
        </div>

        {previewImport.isPending && (
          <p className="text-muted-foreground flex items-center gap-2 text-sm">
            <Loader2 className="size-4 animate-spin" /> Reading the sheet
          </p>
        )}

        {preview && (
          <div className="space-y-3" data-testid="wbs-import-preview">
            <p className="text-sm">
              {preview.sheetName ? `Sheet "${preview.sheetName}": ` : ''}
              {preview.createCount} new, {preview.updateCount} to update,{' '}
              {preview.unchangedCount} unchanged
              {preview.errorCount > 0 && (
                <span className="text-destructive">
                  , {preview.errorCount} with problems
                </span>
              )}
              .
            </p>
            {preview.fileErrors.length > 0 && (
              <ul className="text-destructive list-disc pl-5 text-sm">
                {preview.fileErrors.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            )}
            {preview.rows.length > 0 && (
              <div className="max-h-[50vh] overflow-auto rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Row</TableHead>
                      <TableHead>WBS code</TableHead>
                      <TableHead>Element</TableHead>
                      <TableHead>Package</TableHead>
                      <TableHead>Done by</TableHead>
                      <TableHead>Schedule ID</TableHead>
                      <TableHead className="text-right">Budget</TableHead>
                      <TableHead>Result</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {preview.rows.map((row) => (
                      <TableRow
                        key={row.rowNumber}
                        data-testid={`import-row-${row.rowNumber}`}
                        className={
                          row.errors.length > 0 ? 'bg-destructive/5' : undefined
                        }
                      >
                        <TableCell className="text-muted-foreground text-xs">
                          {row.rowNumber}
                        </TableCell>
                        <TableCell className="font-mono text-xs">
                          {row.wbsCode ?? ''}
                        </TableCell>
                        <TableCell className="text-sm">
                          {row.title ?? ''}
                        </TableCell>
                        <TableCell className="text-sm">
                          {row.workPackage ?? ''}
                        </TableCell>
                        <TableCell className="text-sm">
                          {row.doneBy ?? ''}
                        </TableCell>
                        <TableCell className="text-sm">
                          {row.scheduleId ?? ''}
                        </TableCell>
                        <TableCell className="text-right text-sm whitespace-nowrap">
                          {row.budgetedCost === undefined
                            ? ''
                            : formatInr(row.budgetedCost)}
                        </TableCell>
                        <TableCell className="text-sm">
                          {row.errors.length > 0 ? (
                            <ul className="text-destructive space-y-0.5">
                              {row.errors.map((e) => (
                                <li key={e}>{e}</li>
                              ))}
                            </ul>
                          ) : (
                            <Badge variant="outline">
                              {ACTION_LABELS[row.action]}
                            </Badge>
                          )}
                          {row.warnings.map((w) => (
                            <p
                              key={w}
                              className="mt-1 text-xs text-amber-700 dark:text-amber-400"
                            >
                              {w}
                            </p>
                          ))}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={importWbs.isPending}
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={runImport}
            disabled={!canImport || importWbs.isPending}
          >
            {importWbs.isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <FileSpreadsheet className="size-4" />
            )}
            {preview && preview.errorCount > 0
              ? 'Fix the problems to import'
              : `Import ${writes} row${writes === 1 ? '' : 's'}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
