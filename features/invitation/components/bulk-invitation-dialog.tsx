'use client';

import { useState } from 'react';
import { Download, FileSpreadsheet, Loader2, Send } from 'lucide-react';
import { getErrorMessage, getErrorTitle } from '@tornotron/echno-core';
import { memberInvitationsService } from '@tornotron/echno-core/member-invitations/services';
import {
  useInviteBulkMemberInvitations,
  useMemberInvitationAssignableRoles,
  usePreviewBulkMemberInvitations,
} from '@tornotron/echno-core/member-invitations/hooks';
import {
  BULK_MEMBER_INVITATION_COLUMNS,
  readyBulkMemberInvitationRows,
  type BulkMemberInvitationPreview,
  type BulkMemberInvitationResult,
} from '@tornotron/echno-core/member-invitations/types';
import {
  useEmployeeLookup,
  useManagers,
} from '@tornotron/echno-core/employee/hooks';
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/shadcn/select';
import { toast } from '@/lib/styles/toast-styles';
import { csvBlob } from '@/lib/utils/csv-utils';
import { triggerBlobDownload } from '@/lib/utils/download';
import {
  errorReport,
  errorReportFileName,
  previewErrorRows,
  resultErrorRows,
} from '../lib/bulk-invitation-error-report';
import {
  managerFieldErrorFrom,
  managerRequirement,
} from '../lib/reporting-manager-rule';
import { BulkInvitationPreviewTable } from './bulk-invitation-preview-table';
import { BulkInvitationRecentImports } from './bulk-invitation-recent-imports';
import { BulkInvitationResultSummary } from './bulk-invitation-result-summary';

// Sentinel Select values (shadcn Select forbids an empty-string item value).
export const EMPLOYEE_ROLE = 'employee';
export const SENDER_AS_MANAGER = 'me';

const TEMPLATE_FILENAME = 'employee-invitations.xlsx';

interface BulkInvitationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Invites a list of people from an Excel sheet. The sheet is read on the
 * server and shown row by row, with what is wrong with each row, before
 * anything is sent. One role and one reporting manager apply to everyone on
 * the list. Only the ready rows are invited, each exactly as a single
 * invitation is, and the result shows what happened to every row. Both the
 * preview and the result offer a CSV of the rows that will not be or were not
 * sent, and the dialog opens on the organization's recent imports.
 */
export function BulkInvitationDialog({
  open,
  onOpenChange,
}: BulkInvitationDialogProps) {
  const preview = usePreviewBulkMemberInvitations();
  const invite = useInviteBulkMemberInvitations();
  const { data: assignableRoles, isError: rolesFailed } =
    useMemberInvitationAssignableRoles();
  const roles = rolesFailed ? [] : (assignableRoles ?? []);
  const { data: managers = [] } = useManagers();
  const { data: employeeLookup } = useEmployeeLookup();
  const requirement = managerRequirement(employeeLookup);

  const [roleId, setRoleId] = useState(EMPLOYEE_ROLE);
  const [managerId, setManagerId] = useState(SENDER_AS_MANAGER);
  const [managerError, setManagerError] = useState<string | null>(null);
  const [read, setRead] = useState<BulkMemberInvitationPreview | null>(null);
  const [result, setResult] = useState<BulkMemberInvitationResult | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [chosenName, setChosenName] = useState<string | null>(null);

  const reset = () => {
    setRead(null);
    setResult(null);
    setChosenName(null);
    setManagerError(null);
    preview.reset?.();
    invite.reset?.();
  };

  const close = (next: boolean) => {
    if (!next) reset();
    onOpenChange(next);
  };

  const downloadTemplate = async () => {
    setDownloading(true);
    try {
      const blob = await memberInvitationsService.downloadBulkTemplate();
      triggerBlobDownload(blob, TEMPLATE_FILENAME);
    } catch (error) {
      toast.error(getErrorTitle(error, 'Could not download the template'), {
        description: getErrorMessage(error),
      });
    } finally {
      setDownloading(false);
    }
  };

  const choose = (file: File | null) => {
    setRead(null);
    setResult(null);
    setChosenName(file?.name ?? null);
    if (!file) return;
    preview.mutate(file, {
      onSuccess: setRead,
      onError: (error) =>
        toast.error(getErrorTitle(error, 'Could not read the file'), {
          description: getErrorMessage(error),
        }),
    });
  };

  const ready = read ? readyBulkMemberInvitationRows(read) : [];
  const problems = result
    ? resultErrorRows(read, result)
    : read
      ? previewErrorRows(read)
      : [];

  const downloadErrors = () => {
    triggerBlobDownload(
      csvBlob(errorReport(problems)),
      errorReportFileName(chosenName)
    );
  };

  const errorReportButton = problems.length > 0 && (
    <div className="flex justify-end">
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={downloadErrors}
        data-testid="bulk-invitation-error-report"
      >
        <Download className="size-4" />
        Download error report
      </Button>
    </div>
  );
  const canSend =
    read !== null && read.fileErrors.length === 0 && ready.length > 0;

  const send = () => {
    if (!canSend) return;
    setManagerError(null);
    invite.mutate(
      {
        roleId: roleId === EMPLOYEE_ROLE ? undefined : roleId,
        managerId:
          requirement === 'exempt' || managerId === SENDER_AS_MANAGER
            ? undefined
            : Number.parseInt(managerId, 10),
        rows: ready,
        fileName: chosenName ?? undefined,
      },
      {
        onSuccess: (outcome) => {
          setResult(outcome);
          if (outcome.sentCount > 0) {
            toast.success('Invitations sent', {
              description: `${outcome.sentCount} invitation${outcome.sentCount === 1 ? ' is' : 's are'} on the way.`,
            });
          }
        },
        onError: (error) => {
          const fieldError = managerFieldErrorFrom(error);
          if (fieldError) {
            setManagerError(
              'You are not an active employee of this organization, so choose who the list reports to.'
            );
            return;
          }
          toast.error(getErrorTitle(error, 'Could not send the invitations'), {
            description: getErrorMessage(error),
          });
        },
      }
    );
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-5xl">
        <DialogHeader>
          <DialogTitle>Import people from Excel</DialogTitle>
          <DialogDescription>
            Each person on the list gets an email with a link to join, the same
            invitation a single invite sends. Nobody is added until they accept.
          </DialogDescription>
        </DialogHeader>

        {result ? (
          <div className="space-y-3">
            <BulkInvitationResultSummary result={result} />
            {errorReportButton}
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex flex-col gap-2 rounded-md border p-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-muted-foreground text-sm">
                Columns: {BULK_MEMBER_INVITATION_COLUMNS.join(', ')}. Name and
                Email are required; Designation and Phone may be left blank. Up
                to 500 people, 2 MB.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={downloadTemplate}
                disabled={downloading}
              >
                {downloading ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Download className="size-4" />
                )}
                Download template
              </Button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="bulk-invitation-role">Role for everyone</Label>
                <Select value={roleId} onValueChange={setRoleId}>
                  <SelectTrigger
                    id="bulk-invitation-role"
                    data-testid="bulk-invitation-role"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={EMPLOYEE_ROLE}>Employee</SelectItem>
                    {roles.map((role) => (
                      <SelectItem key={role.id} value={role.id}>
                        {role.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-muted-foreground text-xs">
                  Employee gives only what every employee holds. A role is given
                  across the organization; change it per person later.
                </p>
              </div>

              {requirement !== 'exempt' && (
                <div className="space-y-1.5">
                  <Label htmlFor="bulk-invitation-manager">
                    Reporting manager
                  </Label>
                  <Select
                    value={managerId}
                    onValueChange={(value) => {
                      setManagerError(null);
                      setManagerId(value);
                    }}
                  >
                    <SelectTrigger
                      id="bulk-invitation-manager"
                      aria-invalid={managerError ? true : undefined}
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={SENDER_AS_MANAGER}>Me</SelectItem>
                      {managers.map((manager) => (
                        <SelectItem
                          key={manager.id!}
                          value={manager.id!.toString()}
                        >
                          {manager.name} - {manager.designation}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {managerError && (
                    <p
                      className="text-destructive text-sm"
                      role="alert"
                      data-testid="bulk-invitation-manager-error"
                    >
                      {managerError}
                    </p>
                  )}
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="bulk-invitation-file">Excel or CSV file</Label>
              <Input
                id="bulk-invitation-file"
                type="file"
                disabled={invite.isPending}
                accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
                onChange={(e) => {
                  choose(e.target.files?.[0] ?? null);
                  // Cleared so choosing the same file again (after a fix or a failed read) fires change.
                  e.target.value = '';
                }}
              />
              {chosenName && (
                <p className="text-muted-foreground text-sm">
                  Selected: {chosenName}
                </p>
              )}
            </div>

            {preview.isPending && (
              <p className="text-muted-foreground flex items-center gap-2 text-sm">
                <Loader2 className="size-4 animate-spin" /> Reading the file
              </p>
            )}

            {read && <BulkInvitationPreviewTable preview={read} />}
            {read && errorReportButton}

            {!read && !preview.isPending && (
              <BulkInvitationRecentImports enabled={open} />
            )}
          </div>
        )}

        <DialogFooter>
          {result ? (
            <Button type="button" onClick={() => close(false)}>
              Done
            </Button>
          ) : (
            <>
              <Button
                type="button"
                variant="outline"
                onClick={() => close(false)}
                disabled={invite.isPending}
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={send}
                disabled={!canSend || invite.isPending}
                data-testid="bulk-invitation-send"
              >
                {invite.isPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : read ? (
                  <Send className="size-4" />
                ) : (
                  <FileSpreadsheet className="size-4" />
                )}
                {ready.length > 0
                  ? `Send ${ready.length} invitation${ready.length === 1 ? '' : 's'}`
                  : 'Nothing to send'}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
