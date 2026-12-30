'use client';

/**
 * One page of payment reversal requests, with the decisions the reader may
 * take on each row. Which buttons a row shows is decided in
 * {@link paymentReversalActions}, so the requester never sees an approval.
 */
import Link from 'next/link';
import { format } from 'date-fns';
import { Ban, Check, CheckCheck, Undo2, X } from 'lucide-react';
import {
  paymentReversalStatusBadgeColors,
  paymentReversalStatusLabels,
  reversiblePaymentTypeLabels,
  type PaymentReversal,
} from '@tornotron/echno-core/payment-reversals/types';
import { Badge } from '@/components/shadcn/badge';
import { Button } from '@/components/shadcn/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/shadcn/table';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/shadcn/empty';
import { GatedLink } from '@/components/common/can';
import { formatRupees } from '@/lib/utils/currency';
import {
  paymentLink,
  paymentReversalActions,
  type PaymentReversalAction,
  type PaymentReversalReader,
} from '../lib';

interface PaymentReversalTableProps {
  reversals: PaymentReversal[];
  reader: PaymentReversalReader;
  onAction: (reversal: PaymentReversal, action: PaymentReversalAction) => void;
  emptyTitle: string;
  emptyDescription: string;
}

const BUTTONS: Record<
  PaymentReversalAction,
  { label: string; icon: typeof Check; variant: 'default' | 'outline' }
> = {
  approve: { label: 'Approve', icon: Check, variant: 'default' },
  'second-approval': {
    label: 'Second approval',
    icon: CheckCheck,
    variant: 'default',
  },
  reject: { label: 'Reject', icon: X, variant: 'outline' },
  cancel: { label: 'Withdraw', icon: Ban, variant: 'outline' },
};

/** Outline buttons first, so the approving one sits at the end of the row. */
const ORDER: PaymentReversalAction[] = [
  'cancel',
  'reject',
  'approve',
  'second-approval',
];

function decidedText(reversal: PaymentReversal): string {
  if (reversal.decidedByName) {
    return `${paymentReversalStatusLabels[reversal.status]} by ${reversal.decidedByName}`;
  }
  if (reversal.firstApprovedByName) {
    return `First approved by ${reversal.firstApprovedByName}`;
  }
  return '';
}

export function PaymentReversalTable({
  reversals,
  reader,
  onAction,
  emptyTitle,
  emptyDescription,
}: PaymentReversalTableProps) {
  if (reversals.length === 0) {
    return (
      <Empty variant="default">
        <EmptyMedia variant="icon">
          <Undo2 className="h-6 w-6" />
        </EmptyMedia>
        <EmptyHeader>
          <EmptyTitle>{emptyTitle}</EmptyTitle>
          <EmptyDescription>{emptyDescription}</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Payment</TableHead>
          <TableHead className="text-right">Amount</TableHead>
          <TableHead>Requested by</TableHead>
          <TableHead>Reason</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {reversals.map((reversal) => {
          const actions = paymentReversalActions(reversal, reader);
          const own =
            reader.userId !== undefined &&
            reader.userId === reversal.requestedBy;
          const link = paymentLink(reversal);
          return (
            <TableRow key={reversal.id} data-testid="payment-reversal-row">
              <TableCell>
                <div className="flex flex-col gap-0.5">
                  {link?.access ? (
                    <GatedLink
                      config={link.access}
                      href={link.href}
                      className="font-medium underline-offset-2 hover:underline"
                    >
                      {reversal.paymentNumber}
                    </GatedLink>
                  ) : link ? (
                    <Link
                      href={link.href}
                      className="font-medium underline-offset-2 hover:underline"
                    >
                      {reversal.paymentNumber}
                    </Link>
                  ) : (
                    <span className="font-medium">
                      {reversal.paymentNumber}
                    </span>
                  )}
                  <span className="text-muted-foreground text-xs">
                    {reversiblePaymentTypeLabels[reversal.paymentType]}
                    {reversal.billCount > 1 && `, ${reversal.billCount} bills`}
                  </span>
                </div>
              </TableCell>
              <TableCell className="text-right whitespace-nowrap tabular-nums">
                {formatRupees(reversal.amount)}
              </TableCell>
              <TableCell className="text-sm whitespace-nowrap">
                <div className="flex flex-col">
                  <span>
                    {reversal.requestedByName ?? 'Requester'}
                    {own && (
                      <span className="text-muted-foreground"> (you)</span>
                    )}
                  </span>
                  {reversal.requestedAt && (
                    <span className="text-muted-foreground text-xs">
                      {format(new Date(reversal.requestedAt), 'MMM dd, yyyy')}
                    </span>
                  )}
                </div>
              </TableCell>
              <TableCell className="max-w-md">
                <p className="text-sm break-words whitespace-pre-wrap">
                  {reversal.reason}
                </p>
                {reversal.decisionNote && (
                  <p className="text-muted-foreground text-xs break-words whitespace-pre-wrap">
                    {reversal.decisionNote}
                  </p>
                )}
              </TableCell>
              <TableCell>
                <Badge
                  className={paymentReversalStatusBadgeColors[reversal.status]}
                >
                  {paymentReversalStatusLabels[reversal.status]}
                </Badge>
              </TableCell>
              <TableCell className="text-right">
                {actions.length > 0 ? (
                  <div className="flex justify-end gap-2">
                    {ORDER.filter((a) => actions.includes(a)).map((a) => {
                      const { label, icon: Icon, variant } = BUTTONS[a];
                      return (
                        <Button
                          key={a}
                          size="sm"
                          variant={variant}
                          onClick={() => onAction(reversal, a)}
                        >
                          <Icon className="mr-1 h-3.5 w-3.5" />
                          {label}
                        </Button>
                      );
                    })}
                  </div>
                ) : (
                  <span className="text-muted-foreground text-xs">
                    {decidedText(reversal)}
                  </span>
                )}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
