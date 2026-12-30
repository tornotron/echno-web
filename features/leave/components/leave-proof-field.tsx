'use client';

import { FileText, Paperclip, X } from 'lucide-react';
import type { Attachment } from '@tornotron/echno-core/attachment/types';
import type { LeavePolicy } from '@tornotron/echno-core/leave/types';
import { Button } from '@/components/shadcn/button';
import { Input } from '@/components/shadcn/input';
import { Label } from '@/components/shadcn/label';
import { toast } from '@/lib/styles/toast-styles';
import {
  PROOF_ACCEPT,
  proofFileIssue,
  proofPrompt,
} from '@/features/leave/lib/leave-proof';

interface LeaveProofFieldProps {
  policy: LeavePolicy;
  /** Whether this leave, over the chosen dates, cannot be submitted without proof. */
  required: boolean;
  /** Files chosen in this form and not yet uploaded. */
  files: File[];
  onFilesChange: (files: File[]) => void;
  /** Documents already attached to the draft being edited. */
  attached?: Attachment[];
  onRemoveAttached?: (attachment: Attachment) => void;
  disabled?: boolean;
}

/**
 * The proof step of the leave form. It appears as soon as a leave type that
 * asks for proof is chosen, so attaching the document is part of choosing the
 * type; Submit stays disabled until one is attached.
 */
export function LeaveProofField({
  policy,
  required,
  files,
  onFilesChange,
  attached = [],
  onRemoveAttached,
  disabled,
}: LeaveProofFieldProps) {
  const missing = required && files.length === 0 && attached.length === 0;

  const addFiles = (picked: FileList | null) => {
    if (!picked) return;
    const accepted: File[] = [];
    for (const file of picked) {
      const issue = proofFileIssue(file);
      if (issue) {
        toast.error('File Not Accepted', { description: issue });
      } else {
        accepted.push(file);
      }
    }
    if (accepted.length > 0) onFilesChange([...files, ...accepted]);
  };

  return (
    <div
      className={`space-y-2 rounded-md border p-3 ${missing ? 'border-amber-500' : ''}`}
    >
      <Label htmlFor="leave-proof" className="flex items-center gap-2">
        <Paperclip className="h-4 w-4" />
        Proof {required && <span className="text-destructive">*</span>}
      </Label>
      <p className="text-muted-foreground text-xs">{proofPrompt(policy)}</p>
      <Input
        id="leave-proof"
        type="file"
        multiple
        accept={PROOF_ACCEPT}
        disabled={disabled}
        onChange={(e) => {
          addFiles(e.target.files);
          e.target.value = '';
        }}
      />
      {(attached.length > 0 || files.length > 0) && (
        <ul className="space-y-1 text-sm">
          {attached.map((doc) => (
            <li key={`attached-${doc.id}`} className="flex items-center gap-2">
              <FileText className="h-4 w-4 shrink-0" />
              <span className="truncate">{doc.fileName}</span>
              <span className="text-muted-foreground text-xs">attached</span>
              {onRemoveAttached && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="ml-auto h-6 w-6"
                  aria-label={`Remove ${doc.fileName}`}
                  disabled={disabled}
                  onClick={() => onRemoveAttached(doc)}
                >
                  <X className="h-3 w-3" />
                </Button>
              )}
            </li>
          ))}
          {files.map((file, index) => (
            <li
              key={`${file.name}-${file.size}-${index}`}
              className="flex items-center gap-2"
            >
              <FileText className="h-4 w-4 shrink-0" />
              <span className="truncate">{file.name}</span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="ml-auto h-6 w-6"
                aria-label={`Remove ${file.name}`}
                disabled={disabled}
                onClick={() =>
                  onFilesChange(files.filter((_, i) => i !== index))
                }
              >
                <X className="h-3 w-3" />
              </Button>
            </li>
          ))}
        </ul>
      )}
      {missing && (
        <p className="text-sm text-amber-600">
          Attach proof to submit this request. You can still save it as a draft.
        </p>
      )}
    </div>
  );
}
