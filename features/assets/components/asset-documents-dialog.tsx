'use client';

import { formatDateMedium } from '@/lib/utils/date-utils';
import { Download, FileText } from 'lucide-react';
import { formatFileSize } from '@tornotron/echno-core/attachment/types';
import { useDownloadAttachment } from '@tornotron/echno-core/attachment/hooks';
import { Badge } from '@/components/shadcn/badge';
import { Button } from '@/components/shadcn/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/shadcn/dialog';
import { Skeleton } from '@/components/shadcn/skeleton';
import { useAssetDocuments } from '@/hooks/assets';

interface AssetDocumentsDialogProps {
  assetId: number;
  assetName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Turns `WARRANTY_CARD` into "Warranty card". */
function documentTypeLabel(type: string): string {
  const words = type.toLowerCase().replaceAll('_', ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/**
 * The files filed against an asset (`GET /assets/web/{id}/documents`), each
 * with its type and expiry where one was recorded, and a download. The list
 * is fetched only while the dialog is open.
 */
export function AssetDocumentsDialog({
  assetId,
  assetName,
  open,
  onOpenChange,
}: AssetDocumentsDialogProps) {
  const { data = [], isPending, isError } = useAssetDocuments(assetId, open);
  const { download } = useDownloadAttachment();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Documents</DialogTitle>
          <DialogDescription>
            Invoices, warranties, insurance and other files filed against{' '}
            {assetName}.
          </DialogDescription>
        </DialogHeader>

        {isPending && (
          <div className="space-y-2">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        )}
        {isError && (
          <p className="text-destructive text-sm">
            The documents could not be loaded.
          </p>
        )}
        {!isPending && !isError && data.length === 0 && (
          <p className="text-muted-foreground text-sm">
            No documents have been filed against this asset.
          </p>
        )}
        {!isPending && !isError && data.length > 0 && (
          <ul className="divide-y rounded-lg border">
            {data.map((doc) => (
              <li key={doc.id} className="flex items-center gap-3 p-2 text-sm">
                <FileText className="text-muted-foreground size-4 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{doc.fileName}</p>
                  <p className="text-muted-foreground text-xs">
                    {[
                      doc.documentType && documentTypeLabel(doc.documentType),
                      doc.fileSize > 0 && formatFileSize(doc.fileSize),
                      doc.expiresOn &&
                        `Expires ${formatDateMedium(doc.expiresOn)}`,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>
                {doc.expired && <Badge variant="destructive">Expired</Badge>}
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label={`Download ${doc.fileName}`}
                  disabled={!doc.file}
                  onClick={() => download(doc)}
                >
                  <Download className="size-4" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}
