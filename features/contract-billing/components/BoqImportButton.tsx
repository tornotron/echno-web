'use client';

import { useRouter } from 'next/navigation';
import { FileUp, Loader2 } from 'lucide-react';
import { getErrorMessage } from '@tornotron/echno-core';
import {
  useCreateIngestPackage,
  useSetBoqTarget,
} from '@tornotron/echno-core/document-ingestion/hooks';
import type { ContractBillingSummary } from '@tornotron/echno-core/contract-billing/types';
import { Button } from '@/components/shadcn/button';
import { useEnabledModuleIds } from '@/hooks/use-enabled-module-ids';
import { toast } from '@/lib/styles/toast-styles';
import { routes } from '@/nav';

/**
 * Imports a contract's BOQ from an Excel workbook or a PDF. It opens a
 * document package for the contract's project with this contract as the BOQ
 * target, then goes to the package, where the file is uploaded, its columns
 * confirmed and its rows reviewed before they are written here. Shown only
 * when the organization has document import.
 */
export function BoqImportButton({
  contract,
}: {
  contract: ContractBillingSummary;
}) {
  const router = useRouter();
  const { moduleIds } = useEnabledModuleIds();
  const create = useCreateIngestPackage();
  const setTarget = useSetBoqTarget();

  if (!moduleIds?.has('document-ingestion')) return null;

  const busy = create.isPending || setTarget.isPending;

  const start = async () => {
    try {
      const name = [contract.contractRef, contract.contractName]
        .filter(Boolean)
        .join(' ');
      const pkg = await create.mutateAsync({
        name: `BOQ for ${name}`,
        projectId: contract.projectId,
        stage: 'AWARDED',
      });
      await setTarget.mutateAsync({
        packageId: pkg.id,
        subContractId: contract.subContractId,
      });
      router.push(routes.documentIngestion.detail(pkg.id).href);
    } catch (error) {
      toast.error('The import could not start', {
        description: getErrorMessage(error),
      });
    }
  };

  return (
    <Button
      size="sm"
      variant="outline"
      disabled={busy}
      onClick={() => {
        start().catch(() => {});
      }}
    >
      {busy ? (
        <Loader2 className="size-4 animate-spin" />
      ) : (
        <FileUp className="size-4" />
      )}
      Import from Excel or PDF
    </Button>
  );
}
