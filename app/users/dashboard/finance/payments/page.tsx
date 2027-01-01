'use client';

import { StatTile, StatTileGrid } from '@/components/shared/stat-tiles';
import { useMemo } from 'react';
import { useVendors } from '@tornotron/echno-core/vendor/hooks';
import { usePayments } from '@/hooks/payments';
import { useProjects } from '@tornotron/echno-core/project/hooks';
import { useEmployeeLookup } from '@tornotron/echno-core/employee/hooks';
import { useLabour } from '@tornotron/echno-core/labour/hooks';
import { useSubContracts } from '@/hooks/sub-contracts';
import { PageHeader, ActiveFilterChip } from '@/components/common';
import { useEmployeeFilterFromParams } from '@/hooks/use-employee-filter';
import { Button } from '@/components/shadcn/button';
import { CreditCard, DollarSign, CheckCircle, Clock } from 'lucide-react';
import Link from 'next/link';
import { routes } from '@/nav';
import { ConstructionPaymentVoucherStatus } from '@/types/finance/payment';
import { PaymentsTable } from '@/features/payments';
import { AccessGate } from '@/components/common/access-gate';
import {
  FINANCE_LEDGER_ACCESS,
  FINANCE_CREATE_ACCESS,
} from '@/nav/access/roles';
import { Can } from '@/components/common/can';
import { formatRupeesShort } from '@/lib/utils/currency';

function PaymentsPageContent() {
  const { data: vendors = [] } = useVendors();
  const { data: projects = [] } = useProjects();
  const { data: employees = [] } = useEmployeeLookup();
  const { data: subContracts = [] } = useSubContracts();
  const { data: labour = [] } = useLabour();

  /*
    Both roles narrow on the server, so neither declares an accessor. That is
    the whole reason the payee link waited on echno-backend#638: this listing
    is a Spring `Page` served twenty rows deep, so a browser-side filter over
    it answered "everything paid to X" with whatever the first page happened to
    hold, and a short result then read as a complete answer. `verifier` shipped
    with exactly that flaw and moves onto the endpoint here with the payee.

    Declaring both is also what keeps a chip honest: a role this page does not
    send nulls the filter and the chip together.
  */
  const { employeeId, role, chip } = useEmployeeFilterFromParams({
    roles: {
      payee: {},
      verifier: {},
      raiser: {},
    },
  });

  /*
    The two ids are not interchangeable and the link kinds say which is which.
    The payee is an employee id, set from the creation payload beside vendorId,
    subContractId and labourId and selected by payeeType, so it arrives as
    `?employeeId=`. The verifier is a user id the backend stamps from the
    session, so it arrives as `?userId=`, and so does the raiser, stamped the
    same way at creation. On a fresh database the two sequences
    run in lockstep, so crossing them returns the right rows under the right
    name until they diverge; the role slug is what keeps them apart.
  */
  const params = useMemo(
    () => ({
      employeeId: role === 'payee' ? (employeeId ?? undefined) : undefined,
      verifiedBy: role === 'verifier' ? (employeeId ?? undefined) : undefined,
      raisedBy: role === 'raiser' ? (employeeId ?? undefined) : undefined,
    }),
    [role, employeeId]
  );

  const { data: payments = [], isLoading, isError } = usePayments(params);

  const payeeDatasets = useMemo(
    () => ({
      vendors,
      employees,
      subContracts,
      labour,
    }),
    [vendors, employees, subContracts, labour]
  );

  const projectById = useMemo(() => {
    const m = new Map<number, { projectName: string }>();
    for (const p of projects) m.set(p.id, p);
    return m;
  }, [projects]);

  /** True while a person filter is narrowing the listing on the server. */
  const narrowed = role != null;

  const totalPayments = payments.length;
  const completedPayments = payments.filter(
    (p) => p.status === ConstructionPaymentVoucherStatus.COMPLETED
  ).length;
  const pendingPayments = payments.filter(
    (p) => p.status === ConstructionPaymentVoucherStatus.PENDING
  ).length;
  const totalAmount = payments
    .filter((p) => p.status === ConstructionPaymentVoucherStatus.COMPLETED)
    .reduce((sum, p) => sum + p.amount, 0);

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title="Payments"
        description="Track and manage all financial payments"
        actions={
          <Can config={FINANCE_CREATE_ACCESS}>
            <Button asChild>
              <Link href={routes.finance.payments.new}>New Payment</Link>
            </Button>
          </Can>
        }
      />

      {/*
        Statistics Cards. Withheld while a person filter is active, because
        they summarise the register and the rows below it are one person's
        vouchers. Left rendered, they would sit directly above a chip reading
        "Paid to X" under captions reading "all time", and a reader would take
        them for that person's totals. Recomputing them over the narrowed set
        instead would make the captions state the opposite of the truth, so
        neither reading is offered rather than the wrong one.
      */}
      {!narrowed && (
        <StatTileGrid>
          <StatTile
            label="Total Payments"
            value={totalPayments}
            icon={CreditCard}
            hint="all time"
          />
          <StatTile
            label="Completed"
            value={completedPayments}
            icon={CheckCircle}
            tone="green"
            hint="successfully paid"
          />
          <StatTile
            label="Pending"
            value={pendingPayments}
            icon={Clock}
            tone="amber"
            hint="awaiting payment"
          />
          <StatTile
            label="Total Amount"
            value={formatRupeesShort(totalAmount)}
            icon={DollarSign}
            hint="completed"
          />
        </StatTileGrid>
      )}

      {chip && <ActiveFilterChip {...chip} />}

      <PaymentsTable
        payments={payments}
        isLoading={isLoading}
        isError={isError}
        payeeDatasets={payeeDatasets}
        projectById={projectById}
      />
    </div>
  );
}

export default function PaymentsPage() {
  return (
    <AccessGate
      config={FINANCE_LEDGER_ACCESS}
      subject="view payments"
      allowed="roles your organization has given this permission"
      backHref={routes.finance.href}
      backLabel="Back to Finance"
    >
      <PaymentsPageContent />
    </AccessGate>
  );
}
