'use client';

import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/shadcn/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/shadcn/select';
import { useState, type ReactNode } from 'react';
import { Loader2, ShieldAlert } from 'lucide-react';
import { getErrorMessage } from '@tornotron/echno-core';
import type {
  RaisedRisk,
  RaiseRiskRequest,
} from '@tornotron/echno-core/document-ingestion/types';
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
import { useCan } from '@/hooks/use-can';
import {
  IMPACT_LABELS,
  PROBABILITY_LABELS,
  RISK_CATEGORIES,
  RISK_CATEGORY_LABELS,
  RISK_RESPONSE_LABELS,
  type RiskImpact,
  type RiskProbability,
  type RiskResponseType,
} from '@/types/risk/risk';
import { INGEST_RISK_ACCESS } from '../lib/access';

/**
 * Pieces the register screens share: a loading line, an error line, a plain
 * table, and the button that raises a project risk from a register row.
 */

export function Loading({ text }: { text: string }) {
  return (
    <div className="text-muted-foreground flex items-center gap-2 text-sm">
      <Loader2 className="size-4 animate-spin" />
      {text}
    </div>
  );
}

export function ErrorLine({ error }: { error: unknown }) {
  return (
    <p role="alert" className="text-destructive text-sm">
      {getErrorMessage(error)}
    </p>
  );
}

export function RegisterTable({
  headers,
  children,
  selectionHeader,
  testId,
}: {
  headers: string[];
  children: ReactNode;
  selectionHeader?: ReactNode;
  testId?: string;
}) {
  return (
    <div className="overflow-hidden rounded-lg border">
      <Table data-testid={testId} scrollClassName="max-h-[70vh]">
        <TableHeader>
          <TableRow>
            {selectionHeader && <TableHead>{selectionHeader}</TableHead>}
            {headers.map((header) => (
              <TableHead key={header}>{header}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>{children}</TableBody>
      </Table>
    </div>
  );
}

export const CELL = 'px-2 py-2 align-top';

/** The register's defaults when a field is left alone, as the backend applies them. */
export const RAISE_RISK_DEFAULTS = {
  category: 'contractual-legal',
  probability: 'medium',
  impact: 'moderate',
  responseType: 'mitigate',
} as const satisfies Required<
  Pick<RaiseRiskRequest, 'category' | 'probability' | 'impact' | 'responseType'>
>;

/** Only the fields a person changed or typed, so the backend's defaults fill the rest. */
export function raiseRiskRequest(form: {
  title: string;
  category: string;
  probability: RiskProbability;
  impact: RiskImpact;
  responseType: RiskResponseType;
  owner: string;
}): RaiseRiskRequest {
  const req: RaiseRiskRequest = {
    category: form.category,
    probability: form.probability,
    impact: form.impact,
    responseType: form.responseType,
  };
  if (form.title.trim()) req.title = form.title.trim();
  if (form.owner.trim()) req.owner = form.owner.trim();
  return req;
}

/**
 * Raises a project risk from one register row, once. The button opens a
 * dialog with the risk's title, category, probability, impact, response and
 * owner; each starts at the register's default, and a blank title names the
 * row and its clause. A row that already names a risk says so in place of
 * the button, and raising again answers with the risk raised before. Hidden
 * from a role that may not manage risks.
 */
export function RaiseRiskButton({
  riskId,
  label,
  raise,
  pending,
}: {
  riskId?: string;
  label: string;
  raise: (req: RaiseRiskRequest) => Promise<RaisedRisk | undefined>;
  pending: boolean;
}) {
  const { allowed } = useCan(INGEST_RISK_ACCESS);
  const [open, setOpen] = useState(false);
  const [raised, setRaised] = useState<RaisedRisk | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<string>(
    RAISE_RISK_DEFAULTS.category
  );
  const [probability, setProbability] = useState<RiskProbability>(
    RAISE_RISK_DEFAULTS.probability
  );
  const [impact, setImpact] = useState<RiskImpact>(RAISE_RISK_DEFAULTS.impact);
  const [responseType, setResponseType] = useState<RiskResponseType>(
    RAISE_RISK_DEFAULTS.responseType
  );
  const [owner, setOwner] = useState('');

  if (raised) {
    return (
      <span role="status" className="text-xs">
        {raised.created
          ? `Risk ${raised.riskNumber} raised`
          : `Already raised as ${raised.riskNumber}`}
      </span>
    );
  }
  if (riskId) {
    return <span className="text-muted-foreground text-xs">Risk raised</span>;
  }
  if (!allowed) return null;

  const submit = () => {
    setError(null);
    raise(
      raiseRiskRequest({
        title,
        category,
        probability,
        impact,
        responseType,
        owner,
      })
    )
      .then((risk) => {
        if (risk) {
          setRaised(risk);
          setOpen(false);
        }
      })
      .catch((error_: unknown) => setError(error_));
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={pending}
        aria-label={`Raise a risk: ${label}`}
        onClick={() => {
          setError(null);
          setOpen(true);
        }}
      >
        <ShieldAlert className="size-4" />
        Raise a risk
      </Button>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Raise a risk</DialogTitle>
          <DialogDescription>
            Adds a risk to the project&apos;s register from {label}. The clause
            is quoted as printed.
          </DialogDescription>
        </DialogHeader>
        <form
          className="flex flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <div className="flex flex-col gap-1">
            <Label htmlFor="raise-risk-title">Title</Label>
            <Input
              id="raise-risk-title"
              value={title}
              maxLength={255}
              placeholder="Leave empty to name the clause"
              onChange={(event) => setTitle(event.target.value)}
            />
          </div>
          <div className="flex flex-col gap-1">
            <Label htmlFor="raise-risk-category">Category</Label>
            <Select
              value={String(category ?? '')}
              onValueChange={(nextValue) => setCategory(nextValue)}
            >
              <SelectTrigger id="raise-risk-category" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {RISK_CATEGORIES.map((value) => (
                  <SelectItem key={value} value={String(value)}>
                    {RISK_CATEGORY_LABELS[value]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="flex flex-col gap-1">
              <Label htmlFor="raise-risk-probability">Probability</Label>
              <Select
                value={String(probability ?? '')}
                onValueChange={(nextValue) =>
                  setProbability(nextValue as RiskProbability)
                }
              >
                <SelectTrigger id="raise-risk-probability" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(PROBABILITY_LABELS).map(([value, text]) => (
                    <SelectItem key={value} value={String(value)}>
                      {text}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1">
              <Label htmlFor="raise-risk-impact">Impact</Label>
              <Select
                value={String(impact ?? '')}
                onValueChange={(nextValue) =>
                  setImpact(nextValue as RiskImpact)
                }
              >
                <SelectTrigger id="raise-risk-impact" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(IMPACT_LABELS).map(([value, text]) => (
                    <SelectItem key={value} value={String(value)}>
                      {text}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1">
              <Label htmlFor="raise-risk-response">Response</Label>
              <Select
                value={String(responseType ?? '')}
                onValueChange={(nextValue) =>
                  setResponseType(nextValue as RiskResponseType)
                }
              >
                <SelectTrigger id="raise-risk-response" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(RISK_RESPONSE_LABELS).map(([value, text]) => (
                    <SelectItem key={value} value={String(value)}>
                      {text}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <Label htmlFor="raise-risk-owner">Owner</Label>
            <Input
              id="raise-risk-owner"
              value={owner}
              maxLength={255}
              placeholder="Optional"
              onChange={(event) => setOwner(event.target.value)}
            />
          </div>
          {error !== null && <ErrorLine error={error} />}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending && <Loader2 className="size-4 animate-spin" />}
              Raise the risk
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
