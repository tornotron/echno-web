'use client';

import {
  BillingModel,
  type Bill,
} from '@tornotron/echno-core/contract-billing/types';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/shadcn/card';
import {
  DetailField,
  DetailFieldGrid,
  DetailSummary,
} from '@/components/shared/detail-summary';
import { Input } from '@/components/shadcn/input';
import { DatePicker } from '@/components/shadcn/date-picker';
import { Label } from '@/components/shadcn/label';
import { Textarea } from '@/components/shadcn/textarea';
import { formatDate, formatDateTime } from '../lib/format';
import type { ClaimHeader, MeasurementForm } from '../lib/requests';

interface BillOverviewProps {
  bill: Bill;
  header: ClaimHeader;
  onHeaderChange: (header: ClaimHeader) => void;
  editable: boolean;
  measurement: MeasurementForm;
  onMeasurementChange: (form: MeasurementForm) => void;
  measuring: boolean;
}

function milestoneLabel(bill: Bill) {
  return `${bill.milestoneName ?? '-'} (target ${formatDate(bill.milestoneTargetDate)})`;
}

function stamp(at: Parameters<typeof formatDateTime>[0], by?: string) {
  return at ? `${formatDateTime(at)} by ${by ?? 'unknown'}` : 'Not yet';
}

/**
 * The bill's reference data, folded into one strip under the header. Whatever
 * is being edited in {@link BillOverview} is left out, so it appears once.
 */
export function BillDetails({
  bill,
  editable,
  measuring,
}: {
  bill: Bill;
  editable: boolean;
  measuring: boolean;
}) {
  const ra = bill.billingModel === BillingModel.RUNNING_ACCOUNT;
  const period = `${formatDate(bill.periodFrom)} to ${formatDate(bill.periodTo)}`;
  return (
    <DetailSummary
      title="Bill details"
      facts={[
        { label: 'Contractor', value: bill.contractorName },
        ra
          ? { label: 'Period', value: editable ? '' : period }
          : { label: 'Milestone', value: bill.milestoneName },
        {
          label: "Contractor's bill",
          value: editable ? '' : bill.contractorReference,
        },
        { label: 'Prepared by', value: bill.preparedByName },
      ]}
    >
      <DetailFieldGrid>
        <DetailField label="Project">{bill.projectName || '-'}</DetailField>
        <DetailField label="Contract">
          {`${bill.contractName}${bill.contractRef ? ` (${bill.contractRef})` : ''}`}
        </DetailField>
        <DetailField label="Contractor">
          {bill.contractorName || '-'}
        </DetailField>
        {!ra && (
          <DetailField label="Milestone">{milestoneLabel(bill)}</DetailField>
        )}
        {ra && !editable && (
          <DetailField label="Billing period">{period}</DetailField>
        )}
        {!editable && (
          <>
            <DetailField label="Contractor's bill no.">
              {bill.contractorReference || '-'}
            </DetailField>
            <DetailField label="Location">{bill.location || '-'}</DetailField>
            <DetailField label="Remarks">{bill.remarks || '-'}</DetailField>
          </>
        )}
        <DetailField label="Prepared by">
          {bill.preparedByName || '-'}
        </DetailField>
        <DetailField label="Submitted">
          {stamp(bill.submittedAt, bill.submittedByName)}
        </DetailField>
        <DetailField label="Verified">
          {stamp(bill.verifiedAt, bill.verifiedByName)}
        </DetailField>
        <DetailField label="Certified">
          {stamp(bill.certifiedAt, bill.certifiedByName)}
        </DetailField>
        <DetailField label="Approved">
          {stamp(bill.approvedAt, bill.approvedByName)}
        </DetailField>
        {!measuring && (
          <>
            <DetailField label="Measurement date">
              {formatDate(bill.measurementDate) || '-'}
            </DetailField>
            <DetailField label="Engineer">{bill.measuredBy || '-'}</DetailField>
            <DetailField label="Client representative">
              {bill.clientRepresentative || '-'}
            </DetailField>
          </>
        )}
      </DetailFieldGrid>
      {!bill.measurementDate && !measuring && (
        <p className="text-muted-foreground mt-4 text-sm">
          The joint measurement is recorded after the bill is submitted, on
          site.
        </p>
      )}
    </DetailSummary>
  );
}

/**
 * The forms that are open on the bill right now: the header of the claim while
 * it is a draft or returned, and the measurement header while it is submitted.
 */
export function BillOverview({
  bill,
  header,
  onHeaderChange,
  editable,
  measurement,
  onMeasurementChange,
  measuring,
}: BillOverviewProps) {
  const ra = bill.billingModel === BillingModel.RUNNING_ACCOUNT;
  const set =
    (field: keyof ClaimHeader) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      onHeaderChange({ ...header, [field]: e.target.value });
  const setM =
    (field: 'measuredBy' | 'clientRepresentative') =>
    (e: React.ChangeEvent<HTMLInputElement>) =>
      onMeasurementChange({ ...measurement, [field]: e.target.value });

  return (
    <div className="space-y-4">
      {editable && (
        <Card>
          <CardHeader>
            <CardTitle>Claim details</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {ra && (
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label htmlFor="ov-from">Period from</Label>
                  <DatePicker
                    id="ov-from"
                    value={header.periodFrom}
                    onChange={(next) =>
                      onHeaderChange({ ...header, periodFrom: next })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="ov-to">Period to</Label>
                  <DatePicker
                    id="ov-to"
                    value={header.periodTo}
                    onChange={(next) =>
                      onHeaderChange({ ...header, periodTo: next })
                    }
                  />
                </div>
              </div>
            )}
            <div className="space-y-1">
              <Label htmlFor="ov-ref">Contractor&apos;s bill no.</Label>
              <Input
                id="ov-ref"
                value={header.contractorReference}
                onChange={set('contractorReference')}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="ov-location">Location</Label>
              <Input
                id="ov-location"
                value={header.location}
                onChange={set('location')}
              />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label htmlFor="ov-remarks">Remarks</Label>
              <Textarea
                id="ov-remarks"
                rows={2}
                value={header.remarks}
                onChange={set('remarks')}
              />
            </div>
          </CardContent>
        </Card>
      )}

      {measuring && (
        <Card>
          <CardHeader>
            <CardTitle>Joint measurement</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1">
              <Label htmlFor="jm-date">Measurement date</Label>
              <DatePicker
                id="jm-date"
                value={measurement.measurementDate}
                onChange={(next) =>
                  onMeasurementChange({ ...measurement, measurementDate: next })
                }
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="jm-engineer">Engineer</Label>
              <Input
                id="jm-engineer"
                value={measurement.measuredBy}
                onChange={setM('measuredBy')}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="jm-client">Client representative</Label>
              <Input
                id="jm-client"
                value={measurement.clientRepresentative}
                onChange={setM('clientRepresentative')}
              />
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
