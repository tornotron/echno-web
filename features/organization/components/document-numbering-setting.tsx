'use client';

import { useMemo, useState } from 'react';
import type { DocumentNumbering } from '@tornotron/echno-core/organization/types';
import { Hash } from 'lucide-react';
import {
  useDocumentNumbering,
  useSetDocumentNumbering,
} from '@tornotron/echno-core/organization/hooks';
import {
  DOCUMENT_NUMBER_PREFIX_MAX_LENGTH,
  DOCUMENT_NUMBER_PREVIEW_FAMILIES,
  documentNumberPrefixError,
  formatDocumentNumber,
} from '@tornotron/echno-core/organization/types';
import { ApiError } from '@/lib/api/api-client';
import { useCan } from '@/hooks/use-can';
import {
  ORG_ADMIN_EDIT_ACCESS,
  ORG_ADMIN_READ_ACCESS,
} from '@/nav/access/roles';
import { Badge } from '@/components/shadcn/badge';
import { Button } from '@/components/shadcn/button';
import { Input } from '@/components/shadcn/input';
import { Label } from '@/components/shadcn/label';
import { Switch } from '@/components/shadcn/switch';
import { Separator } from '@/components/shadcn/separator';
import { Skeleton } from '@/components/shadcn/skeleton';
import { toast } from '@/lib/styles/toast-styles';
import { userFacingErrorMessage } from '@/lib/utils/api-utils';

/** Sample sequences, the ones the backend's own examples use. */
const SAMPLE_SEQUENCE = 42;
const SAMPLE_INVOICE_SEQUENCE = 123;

/** The rows of the live preview: what each family would print under the draft. */
export const DOCUMENT_NUMBER_PREVIEW_ROWS = [
  {
    label: 'Purchase order',
    family: DOCUMENT_NUMBER_PREVIEW_FAMILIES.purchaseOrder,
    sequence: SAMPLE_SEQUENCE,
  },
  {
    label: 'Customer invoice',
    family: DOCUMENT_NUMBER_PREVIEW_FAMILIES.invoice,
    sequence: SAMPLE_INVOICE_SEQUENCE,
  },
  {
    label: 'Construction invoice (sales and service)',
    family: DOCUMENT_NUMBER_PREVIEW_FAMILIES.constructionInvoice,
    sequence: SAMPLE_INVOICE_SEQUENCE,
  },
] as const;

/** The 403 the backend returns to anyone without org-admin access. */
function isForbidden(error: unknown): boolean {
  return error instanceof ApiError && error.status === 403;
}

/**
 * The organization's document numbering: the prefix every new number opens
 * with and whether numbers carry the month, with a live preview of what a
 * purchase order and the two GST invoice series would print. Shown to org
 * admins only (`org-admin:read`); changing it needs `org-admin:edit`. Renders
 * its own heading and separator so that nothing is left behind for anyone
 * else.
 */
export function DocumentNumberingSetting({
  organizationId,
  today,
}: {
  organizationId: number;
  /** The date the preview is labelled with. Injected by tests. */
  today?: Date;
}) {
  const { allowed: mayRead, isLoading: readLoading } = useCan(
    ORG_ADMIN_READ_ACCESS
  );
  const { allowed: mayChange, isLoading: editLoading } = useCan(
    ORG_ADMIN_EDIT_ACCESS
  );
  const numbering = useDocumentNumbering(
    organizationId,
    mayRead && !readLoading
  );
  const [previewDate] = useState(() => today ?? new Date());

  if (readLoading || !mayRead) {
    return null;
  }

  const stored = numbering.data;

  return (
    <>
      <Separator />
      <div>
        <h3 className="mb-4 text-lg font-medium text-zinc-900 dark:text-zinc-100">
          Document Numbers
        </h3>
        <div
          data-testid="document-numbering-setting"
          className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
              <p className="flex items-center gap-2 font-medium text-zinc-900 dark:text-zinc-100">
                <Hash className="h-4 w-4" />
                Document numbers
              </p>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                The prefix every new document number starts with, and whether
                numbers carry the month of the document date. GST invoices never
                carry the month.
              </p>
            </div>
            {numbering.isError && isForbidden(numbering.error) ? (
              <Badge variant="outline">Admin only</Badge>
            ) : numbering.isError ? (
              <Badge variant="outline">Unavailable</Badge>
            ) : null}
          </div>

          {numbering.isPending ? (
            <Skeleton className="mt-4 h-24 w-full" />
          ) : stored ? (
            // Keyed on what is stored, so a save (or another admin's change
            // read back) starts the form again from the stored values.
            <DocumentNumberingForm
              key={`${stored.prefix}|${stored.includeMonth}`}
              organizationId={organizationId}
              stored={stored}
              canChange={mayChange && !editLoading}
              previewDate={previewDate}
            />
          ) : null}
        </div>
      </div>
    </>
  );
}

function DocumentNumberingForm({
  organizationId,
  stored,
  canChange,
  previewDate,
}: {
  organizationId: number;
  stored: DocumentNumbering;
  canChange: boolean;
  previewDate: Date;
}) {
  const save = useSetDocumentNumbering();
  const [prefix, setPrefix] = useState(stored.prefix);
  const [includeMonth, setIncludeMonth] = useState(stored.includeMonth);

  const prefixError = documentNumberPrefixError(prefix);
  const changed =
    prefix !== stored.prefix || includeMonth !== stored.includeMonth;

  const preview = useMemo(
    () =>
      DOCUMENT_NUMBER_PREVIEW_ROWS.map((row) => ({
        label: row.label,
        number: prefixError
          ? null
          : formatDocumentNumber(
              row.family,
              { prefix, includeMonth },
              row.sequence,
              previewDate
            ),
      })),
    [prefix, includeMonth, prefixError, previewDate]
  );

  const onSave = async () => {
    if (!canChange || prefixError || !changed) return;
    try {
      await save.mutateAsync({
        id: organizationId,
        data: { prefix, includeMonth },
      });
      toast.success('Document numbering saved');
    } catch (error) {
      toast.error(
        userFacingErrorMessage(
          error,
          'The document numbering could not be saved.'
        )
      );
    }
  };

  return (
    <div className="mt-4 space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor="document-number-prefix">Prefix</Label>
          <Input
            id="document-number-prefix"
            value={prefix}
            maxLength={DOCUMENT_NUMBER_PREFIX_MAX_LENGTH}
            autoComplete="off"
            spellCheck={false}
            disabled={!canChange || save.isPending}
            aria-invalid={!!prefixError}
            aria-describedby="document-number-prefix-help"
            onChange={(event) => setPrefix(event.target.value.toUpperCase())}
          />
          <p
            id="document-number-prefix-help"
            role={prefixError ? 'alert' : undefined}
            className={
              prefixError ? 'text-destructive text-xs' : 'text-xs text-zinc-500'
            }
          >
            {prefixError ??
              '2 to 5 characters, uppercase letters A to Z and digits 0 to 9.'}
          </p>
        </div>
        <div className="flex items-center justify-between gap-4 rounded-lg border border-zinc-200 p-3 dark:border-zinc-800">
          <Label htmlFor="document-number-include-month">
            Include the month
          </Label>
          <Switch
            id="document-number-include-month"
            aria-label="Include the month in document numbers"
            checked={includeMonth}
            disabled={!canChange || save.isPending}
            onCheckedChange={setIncludeMonth}
          />
        </div>
      </div>

      <div>
        <p className="mb-2 text-sm font-medium text-zinc-900 dark:text-zinc-100">
          Preview
        </p>
        <dl
          data-testid="document-number-preview"
          className="divide-y divide-zinc-200 rounded-lg border border-zinc-200 text-sm dark:divide-zinc-800 dark:border-zinc-800"
        >
          {preview.map((row) => (
            <div
              key={row.label}
              className="flex items-center justify-between gap-4 px-3 py-2"
            >
              <dt className="text-zinc-600 dark:text-zinc-400">{row.label}</dt>
              <dd className="font-mono text-zinc-900 dark:text-zinc-100">
                {row.number ?? '–'}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <p className="text-xs text-zinc-500">
        Changing the prefix or the month setting affects new documents only.
        Numbers already issued keep their prefix and shape, and each sequence
        carries on from where it is.
      </p>

      {canChange && (
        <div className="flex justify-end gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={!changed || save.isPending}
            onClick={() => {
              setPrefix(stored.prefix);
              setIncludeMonth(stored.includeMonth);
            }}
          >
            Reset
          </Button>
          <Button
            size="sm"
            disabled={!changed || !!prefixError || save.isPending}
            onClick={() => void onSave()}
          >
            {save.isPending ? 'Saving…' : 'Save'}
          </Button>
        </div>
      )}
    </div>
  );
}
