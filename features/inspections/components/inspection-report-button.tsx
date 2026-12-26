'use client';

import { useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import { Button } from '@/components/shadcn/button';
import { toast } from '@/lib/styles/toast-styles';
import { inspectionService } from '@/services/inspection-service';

interface InspectionReportButtonProps {
  inspectionId: string;
  fileName?: string;
}

/** Downloads the server-rendered PDF report of one inspection. */
export function InspectionReportButton({
  inspectionId,
  fileName,
}: InspectionReportButtonProps) {
  const [isDownloading, setIsDownloading] = useState(false);

  const handleDownload = async () => {
    setIsDownloading(true);
    try {
      const blob = await inspectionService.downloadPdf(inspectionId);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `${fileName || 'inspection'}.pdf`;
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch {
      toast.error(
        'Failed to download the inspection report. Please try again.'
      );
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <Button variant="outline" onClick={handleDownload} disabled={isDownloading}>
      {isDownloading ? (
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
      ) : (
        <Download className="mr-2 h-4 w-4" />
      )}
      Download report
    </Button>
  );
}
