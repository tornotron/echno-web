'use client';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/shadcn/select';
import { useState } from 'react';
import { ListTree, Loader2, Send } from 'lucide-react';
import { getErrorMessage } from '@tornotron/echno-core';
import { useBillingContracts } from '@tornotron/echno-core/contract-billing/hooks';
import {
  useApplyCandidates,
  useBuildBoqWbs,
  useIngestCandidates,
  useSetBoqTarget,
} from '@tornotron/echno-core/document-ingestion/hooks';
import type {
  ApplyResult,
  BoqWbsResult,
  IngestPackage,
} from '@tornotron/echno-core/document-ingestion/types';
import { boqItemOf } from '@tornotron/echno-core/document-ingestion/types';
import { Button } from '@/components/shadcn/button';
import { Label } from '@/components/shadcn/label';
import { sourceLabel } from '../lib/cells';

interface BoqApplyPanelProps {
  pkg: IngestPackage;
  fileNames: Record<string, string>;
}

/**
 * Picks the sub-contract the package's BOQ goes to and writes the accepted
 * rows to it. With no contract picked, the accepted rows stay on the package
 * as its tender BOQ, and the backend says so when apply is pressed. A row the
 * contract refuses turns "Not applied" with the reason, listed here, and the
 * person corrects and accepts it again in the review table.
 *
 * It also builds the project's WBS from the BOQ's sections: one element per
 * sheet and one per section heading under it, budgeted from the accepted
 * rows. Building again keeps the elements already there.
 */
export function BoqApplyPanel({ pkg, fileNames }: BoqApplyPanelProps) {
  const contracts = useBillingContracts({
    projectId: pkg.projectId,
    pageSize: 200,
  });
  const setTarget = useSetBoqTarget();
  const apply = useApplyCandidates();
  const failed = useIngestCandidates(pkg.id, {
    kind: 'BOQ_ITEM',
    status: 'APPLY_FAILED',
    size: 200,
  });
  const [result, setResult] = useState<ApplyResult | null>(null);
  const buildWbs = useBuildBoqWbs();
  const [wbsResult, setWbsResult] = useState<BoqWbsResult | null>(null);

  const options = contracts.data?.content ?? [];
  const target = pkg.subContractId;
  const targetListed =
    target === undefined || options.some((c) => c.subContractId === target);

  const runApply = async () => {
    setResult(null);
    const outcome = await apply.mutateAsync({
      packageId: pkg.id,
      kind: 'BOQ_ITEM',
    });
    if (outcome) setResult(outcome);
  };

  const failedRows = failed.data?.content ?? [];

  return (
    <div className="flex flex-col gap-4" data-testid="boq-apply">
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="boq-target">Contract</Label>
          <Select
            value={String(target ?? '')}
            disabled={setTarget.isPending}
            onValueChange={(nextValue) => {
              const value = nextValue;
              setResult(null);
              setTarget.mutate({
                packageId: pkg.id,
                subContractId: value ? Number(value) : null,
              });
            }}
          >
            <SelectTrigger id="boq-target" className="min-w-72">
              <SelectValue
                placeholder={<>No contract, keep as the tender BOQ</>}
              />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">
                No contract, keep as the tender BOQ
              </SelectItem>
              {!targetListed && (
                <SelectItem value={String(target)}>
                  Contract #{target}
                </SelectItem>
              )}
              {options.map((contract) => (
                <SelectItem
                  key={contract.subContractId}
                  value={String(contract.subContractId)}
                >
                  {[contract.contractRef, contract.contractName]
                    .filter(Boolean)
                    .join(' ')}
                  {contract.contractorName
                    ? `, ${contract.contractorName}`
                    : ''}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button
          type="button"
          disabled={apply.isPending}
          onClick={() => {
            runApply().catch(() => {});
          }}
        >
          {apply.isPending ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Send className="size-4" />
          )}
          Apply to contract
        </Button>
      </div>
      <p className="text-muted-foreground text-sm">
        {target === undefined
          ? 'No contract is picked. Accepted rows stay on this package as its tender BOQ until you pick one.'
          : 'Accepted rows are written to this contract as its BOQ lines. You cannot change the contract once a row is applied.'}
        {pkg.projectId === undefined &&
          ' The package has no project, so every contract is listed.'}
      </p>
      {contracts.isError && (
        <p role="alert" className="text-destructive text-sm">
          The contract list did not load: {getErrorMessage(contracts.error)}
        </p>
      )}
      {setTarget.isError && (
        <p role="alert" className="text-destructive text-sm">
          {getErrorMessage(setTarget.error)}
        </p>
      )}
      {apply.isError && (
        <p role="alert" className="text-destructive text-sm">
          {getErrorMessage(apply.error)}
        </p>
      )}
      {result && (
        <p role="status" className="text-sm">
          Applied {result.applied}, failed {result.failed}, still to apply{' '}
          {result.remaining}.
          {result.remaining > 0 && ' Press apply again to carry on.'}
        </p>
      )}
      <div className="flex flex-col gap-2 border-t pt-4">
        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            variant="outline"
            disabled={buildWbs.isPending || pkg.projectId === undefined}
            onClick={() => {
              setWbsResult(null);
              buildWbs
                .mutateAsync(pkg.id)
                .then(setWbsResult)
                .catch(() => {});
            }}
          >
            {buildWbs.isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <ListTree className="size-4" />
            )}
            Build WBS from sections
          </Button>
          <p className="text-muted-foreground text-sm">
            {pkg.projectId === undefined
              ? 'Link the package to a project to build its WBS.'
              : 'Each sheet becomes a WBS element and each section heading an element under it, budgeted from the accepted rows.'}
          </p>
        </div>
        {buildWbs.isError && (
          <p role="alert" className="text-destructive text-sm">
            {getErrorMessage(buildWbs.error)}
          </p>
        )}
        {wbsResult && (
          <div role="status" className="flex flex-col gap-1 text-sm">
            <p>
              Made {wbsResult.created} WBS elements, kept {wbsResult.kept}{' '}
              already there, from {wbsResult.rowsCounted} accepted rows.
              {wbsResult.rowsWithoutAmount > 0 &&
                ` ${wbsResult.rowsWithoutAmount} of them had no amount and added nothing.`}
              {wbsResult.kept > 0 &&
                ' Kept elements keep their budget; edit it on the WBS if rows were accepted since.'}
            </p>
            <ul className="list-disc pl-5">
              {wbsResult.elements.map((e) => (
                <li key={e.id} className={e.parentId ? 'ml-4' : undefined}>
                  {e.wbsCode} {e.title}: {formatAmount(e.budgetedCost)} (
                  {e.rows} rows{e.outcome === 'KEPT' ? ', kept' : ''})
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      {failedRows.length > 0 && (
        <div className="flex flex-col gap-2 text-sm">
          <p className="font-medium">
            Rows the contract refused ({failedRows.length})
          </p>
          <p className="text-muted-foreground">
            Correct each row in the review table, accept it again, then apply.
          </p>
          <ul className="list-disc pl-5">
            {failedRows.map((c) => {
              const docName = c.documentId
                ? fileNames[c.documentId]
                : undefined;
              return (
                <li key={c.id}>
                  {sourceLabel(c, docName)}: {boqItemOf(c).description ?? ''}.{' '}
                  <span className="text-destructive">
                    {c.applyError ?? 'No reason was given.'}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

function formatAmount(value: number): string {
  return value.toLocaleString('en-IN', { maximumFractionDigits: 2 });
}
