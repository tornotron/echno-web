'use client';

import { useState } from 'react';
import { FileSpreadsheet } from 'lucide-react';
import { Button } from '@/components/shadcn/button';
import { BulkInvitationDialog } from './bulk-invitation-dialog';

/** Opens the Excel import beside the single invite action. */
export function BulkInvitationButton({
  variant = 'outline',
}: {
  variant?: 'outline' | 'default';
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="button" variant={variant} onClick={() => setOpen(true)}>
        <FileSpreadsheet className="mr-2 h-4 w-4" />
        Import from Excel
      </Button>
      <BulkInvitationDialog open={open} onOpenChange={setOpen} />
    </>
  );
}
