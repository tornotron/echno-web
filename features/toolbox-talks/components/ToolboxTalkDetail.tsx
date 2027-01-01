'use client';

import { formatDateMedium } from '@/lib/utils/date-utils';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/shadcn/select';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  FileDown,
  Loader2,
  Pencil,
  UserMinus,
  UserPlus,
  Users,
} from 'lucide-react';
import { getErrorMessage } from '@tornotron/echno-core';
import { useEmployeeLookup } from '@tornotron/echno-core/employee/hooks';
import { EmployeeStatus } from '@tornotron/echno-core/employee/types';
import { useProjects } from '@tornotron/echno-core/project/hooks';
import {
  useAddToolboxTalkAttendees,
  useRecordToolboxTalk,
  useRemoveToolboxTalkAttendee,
  useToolboxTalk,
} from '@tornotron/echno-core/toolbox-talks/hooks';
import { toolboxTalksService } from '@tornotron/echno-core/toolbox-talks/services';
import { ToolboxTalkStatus } from '@tornotron/echno-core/toolbox-talks/types';
import { Badge } from '@/components/shadcn/badge';
import { Button } from '@/components/shadcn/button';
import { Skeleton } from '@/components/shadcn/skeleton';
import {
  DetailField,
  DetailFieldGrid,
  DetailSummary,
} from '@/components/shared/detail-summary';
import { StatTile, StatTileGrid } from '@/components/shared/stat-tiles';
import { triggerBlobDownload } from '@/lib/utils/download';
import { routes } from '@/nav';
import { toolboxTalkStatusLabels } from '../lib/labels';
import { ToolboxTalkLocation } from './ToolboxTalkLocation';
import { ToolboxTalkPhotos } from './ToolboxTalkPhotos';
import { Can } from '@/components/common/can';
import { TOOLBOX_TALK_EDIT_ACCESS } from '@/nav/access/roles';
import { EmptyState } from '@/components/common';
import { Card } from '@/components/shadcn/card';

interface ToolboxTalkDetailProps {
  talkId: string;
}

export function ToolboxTalkDetail({ talkId }: ToolboxTalkDetailProps) {
  const { data: talk, isPending, isError, error } = useToolboxTalk(talkId);
  const { data: projects = [] } = useProjects();
  const { data: employees = [] } = useEmployeeLookup();
  const record = useRecordToolboxTalk();
  const addAttendees = useAddToolboxTalkAttendees();
  const removeAttendee = useRemoveToolboxTalkAttendee();
  const [candidate, setCandidate] = useState('');
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const employeeName = useMemo(() => {
    const byId = new Map(
      employees.map((employee) => [employee.id, employee.name])
    );
    return (id: number) => byId.get(id) ?? `#${id}`;
  }, [employees]);

  if (isPending) {
    return (
      <div className="flex flex-col gap-3">
        <Skeleton className="h-6 w-1/2" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }
  if (isError || !talk) {
    return (
      <p role="alert" className="text-destructive text-sm">
        {getErrorMessage(error)}
      </p>
    );
  }

  const draft = talk.status === ToolboxTalkStatus.DRAFT;
  const present = new Set(
    talk.attendees.map((attendee) => attendee.employeeId)
  );
  const addable = employees.filter(
    (employee) =>
      employee.status === EmployeeStatus.active && !present.has(employee.id)
  );
  const project = projects.find((item) => item.id === talk.projectId);
  const busy =
    record.isPending || addAttendees.isPending || removeAttendee.isPending;
  const failure = record.isError
    ? record.error
    : addAttendees.isError
      ? addAttendees.error
      : removeAttendee.isError
        ? removeAttendee.error
        : null;

  const projectName = project?.projectName ?? `#${talk.projectId}`;
  const heldOn = `${formatDateMedium(talk.talkDate)}${
    talk.talkTime ? ` at ${talk.talkTime.slice(0, 5)}` : ''
  }`;

  const downloadPdf = async () => {
    setDownloading(true);
    setDownloadError(null);
    try {
      const blob = await toolboxTalksService.downloadPdf(talk.id);
      triggerBlobDownload(
        blob,
        `toolbox-talk-${talk.talkDate}-${talk.id.slice(0, 8)}.pdf`
      );
    } catch (error_) {
      setDownloadError(getErrorMessage(error_));
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6" data-testid="toolbox-talk-detail">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-semibold">{talk.topic}</h2>
          <Badge variant={draft ? 'outline' : 'default'}>
            {toolboxTalkStatusLabels[talk.status]}
          </Badge>
        </div>
        <div className="flex flex-wrap gap-2">
          {draft && (
            <Can config={TOOLBOX_TALK_EDIT_ACCESS}>
              <Button variant="outline" size="sm" asChild>
                <Link href={routes.toolboxTalks.detail(talk.id).edit}>
                  <Pencil className="size-4" />
                  Edit
                </Link>
              </Button>
            </Can>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={downloadPdf}
            disabled={downloading}
          >
            {downloading ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <FileDown className="size-4" />
            )}
            Download PDF
          </Button>
          {draft && (
            <Button
              size="sm"
              disabled={busy || talk.attendees.length === 0}
              title={
                talk.attendees.length === 0
                  ? 'Add at least one attendee first'
                  : undefined
              }
              onClick={() => record.mutate(talk.id)}
            >
              {record.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <CheckCircle2 className="size-4" />
              )}
              Record talk
            </Button>
          )}
        </div>
      </div>

      <DetailSummary
        title="Talk details"
        data-testid="toolbox-talk-info"
        facts={[
          { label: 'Project', value: projectName },
          { label: 'Held on', value: heldOn },
          {
            label: 'Conducted by',
            value: employeeName(talk.conductorEmployeeId),
          },
        ]}
      >
        <DetailFieldGrid>
          <DetailField label="Project">{projectName}</DetailField>
          <DetailField label="Location">
            <ToolboxTalkLocation
              projectId={talk.projectId}
              spatialNodeId={talk.spatialNodeId}
            />
          </DetailField>
          <DetailField label="Held on">{heldOn}</DetailField>
          <DetailField label="Conducted by">
            {employeeName(talk.conductorEmployeeId)}
          </DetailField>
          {talk.recordedAt && (
            <DetailField label="Recorded">
              {new Date(talk.recordedAt).toLocaleString()}
            </DetailField>
          )}
        </DetailFieldGrid>
      </DetailSummary>

      <StatTileGrid>
        <StatTile
          label="Attendees"
          icon={Users}
          value={talk.attendees.length}
          tone={draft && talk.attendees.length === 0 ? 'amber' : 'neutral'}
          onClick={() =>
            document
              .querySelector('#toolbox-talk-attendees')
              ?.scrollIntoView({ behavior: 'smooth' })
          }
        />
      </StatTileGrid>

      {talk.notes && (
        <section className="flex flex-col gap-1">
          <h3 className="text-sm font-medium">Notes</h3>
          <p className="text-sm whitespace-pre-wrap">{talk.notes}</p>
        </section>
      )}

      <section
        id="toolbox-talk-attendees"
        className="flex flex-col gap-2"
        data-testid="toolbox-talk-attendees"
      >
        <h3 className="text-sm font-medium">
          Attendees ({talk.attendees.length})
        </h3>
        {talk.attendees.length === 0 && (
          <Card className="py-0">
            <EmptyState
              size="compact"
              icon={Users}
              title="Nobody has been added yet"
              description="Add the people who attended before recording the talk."
            />
          </Card>
        )}
        {talk.attendees.length > 0 && (
          <ul className="bg-card flex flex-col divide-y rounded-xl border">
            {talk.attendees.map((attendee) => (
              <li
                key={attendee.employeeId}
                className="flex items-center justify-between px-3 py-2 text-sm"
              >
                <span>{employeeName(attendee.employeeId)}</span>
                {draft && (
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={busy}
                    aria-label={`Remove ${employeeName(attendee.employeeId)}`}
                    onClick={() =>
                      removeAttendee.mutate({
                        id: talk.id,
                        employeeId: attendee.employeeId,
                      })
                    }
                  >
                    <UserMinus className="size-4" />
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
        {draft && (
          <div className="flex items-center gap-2">
            <Select
              value={String(candidate ?? '')}
              onValueChange={(nextValue) => setCandidate(nextValue)}
            >
              <SelectTrigger aria-label="Add attendee" className="w-full">
                <SelectValue placeholder={<>Select an employee</>} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">Select an employee</SelectItem>
                {addable.map((employee) => (
                  <SelectItem
                    key={employee.id}
                    value={String(String(employee.id))}
                  >
                    {employee.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              size="sm"
              disabled={busy || candidate === ''}
              onClick={() => {
                addAttendees.mutate(
                  { id: talk.id, data: { employeeIds: [Number(candidate)] } },
                  { onSuccess: () => setCandidate('') }
                );
              }}
            >
              <UserPlus className="size-4" />
              Add
            </Button>
          </div>
        )}
      </section>

      <ToolboxTalkPhotos talkId={talk.id} />

      {(failure || downloadError) && (
        <p role="alert" className="text-destructive text-sm">
          {downloadError ?? getErrorMessage(failure)}
        </p>
      )}
    </div>
  );
}
