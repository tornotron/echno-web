'use client';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/shadcn/select';
import { useRef, useState, type ReactNode } from 'react';
import { Download, Loader2, Plus, Trash2, Upload } from 'lucide-react';
import { getErrorMessage } from '@tornotron/echno-core';
import { attachmentService } from '@tornotron/echno-core/attachment/services';
import {
  useCompanyProfile,
  useDeleteCompanyEvidence,
  usePresignCompanyEvidence,
  useRegisterCompanyEvidence,
  useSaveCompanyProfile,
} from '@tornotron/echno-core/document-ingestion/hooks';
import { documentIngestionService } from '@tornotron/echno-core/document-ingestion/services';
import {
  EVIDENCE_SECTIONS,
  type CompanyEvidence,
  type CompanyProfile,
  type EvidenceSection,
} from '@tornotron/echno-core/document-ingestion/types';
import { Button } from '@/components/shadcn/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/shadcn/card';
import { Input } from '@/components/shadcn/input';
import { Label } from '@/components/shadcn/label';
import { useCan } from '@/hooks/use-can';
import { INGEST_ADMIN_ACCESS } from '../lib/access';
import { toForm, toRequest, type ProfileForm } from '../lib/company-profile';
import { formatBytes } from '../lib/workbook';
import { CELL, ErrorLine, Loading, RegisterTable } from './RegisterParts';
import { EmptyState } from '@/components/common';

export const evidenceSectionLabels: Record<EvidenceSection, string> = {
  TURNOVER: 'Turnover',
  SIMILAR_PROJECTS: 'Similar projects',
  EXPERIENCE: 'Experience',
  EQUIPMENT: 'Equipment',
  PERSONNEL: 'Personnel',
  OTHER: 'Other',
};

/** Evidence files the backend accepts: PDF, images, Excel and Word. */
const EVIDENCE_ACCEPT = '.pdf,.jpg,.jpeg,.png,.webp,.xlsx,.xls,.docx';

/**
 * The organization's company profile for bidding: years in business,
 * turnover by financial year, similar projects, equipment and personnel,
 * with the evidence files behind them. The Tender Compliance Matrix compares
 * a tender's qualification requirements against it; a field left empty shows
 * there as unknown. Everyone who reads the module sees it; only a system
 * admin edits it.
 */
export function CompanyProfileEditor() {
  const { allowed: canEdit, isLoading: accessLoading } =
    useCan(INGEST_ADMIN_ACCESS);
  const profile = useCompanyProfile();

  if (profile.isLoading || accessLoading) {
    return <Loading text="Loading the company profile" />;
  }
  if (profile.isError) return <ErrorLine error={profile.error} />;
  return (
    <div className="space-y-4 sm:space-y-6" data-testid="company-profile">
      <ProfileFields
        key={profile.data?.updatedAt ?? 'new'}
        profile={profile.data}
        canEdit={canEdit}
      />
      <EvidenceFiles
        evidence={profile.data?.evidence ?? []}
        canEdit={canEdit}
      />
    </div>
  );
}

function ProfileFields({
  profile,
  canEdit,
}: {
  profile: CompanyProfile | undefined;
  canEdit: boolean;
}) {
  const [form, setForm] = useState<ProfileForm>(() => toForm(profile));
  const [problem, setProblem] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const save = useSaveCompanyProfile();

  const edit = (next: Partial<ProfileForm>) => {
    setSaved(false);
    setForm((current) => ({ ...current, ...next }));
  };

  const submit = () => {
    setProblem(null);
    setSaved(false);
    const result = toRequest(form);
    if ('problem' in result) {
      setProblem(result.problem);
      return;
    }
    save.mutate(result.request, { onSuccess: () => setSaved(true) });
  };

  return (
    <form
      className="space-y-4 sm:space-y-6"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <Card>
        <CardHeader>
          <CardTitle>Company</CardTitle>
          <CardDescription>
            {profile?.updatedAt
              ? `Last saved ${profile.updatedAt.slice(0, 16).replace('T', ' ')}.`
              : 'Not saved yet. Every field shows as unknown in the compliance matrix until it is filled in.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex max-w-xs flex-col gap-1">
            <Label htmlFor="profile-years">Years in business</Label>
            <Input
              id="profile-years"
              inputMode="numeric"
              value={form.yearsInBusiness}
              disabled={!canEdit}
              onChange={(event) =>
                edit({ yearsInBusiness: event.target.value })
              }
            />
          </div>
        </CardContent>
      </Card>

      <RowSection
        title="Turnover"
        description="Annual turnover by financial year, written as 2025-26."
        headers={['Financial year', 'Amount']}
        rows={form.turnover}
        canEdit={canEdit}
        empty={{ financialYear: '', amount: '' }}
        onChange={(turnover) => edit({ turnover })}
        cells={(row, set, i) => [
          <Input
            key="year"
            aria-label={`Turnover row ${i + 1} financial year`}
            value={row.financialYear}
            placeholder="2025-26"
            disabled={!canEdit}
            onChange={(e) => set({ financialYear: e.target.value })}
          />,
          <Input
            key="amount"
            aria-label={`Turnover row ${i + 1} amount`}
            inputMode="decimal"
            value={row.amount}
            disabled={!canEdit}
            onChange={(e) => set({ amount: e.target.value })}
          />,
        ]}
      />

      <RowSection
        title="Similar projects"
        description="Completed works a tender may ask for, with their value and year."
        headers={['Name', 'Client', 'Value', 'Completed', 'Description']}
        rows={form.similarProjects}
        canEdit={canEdit}
        empty={{
          name: '',
          client: '',
          value: '',
          completedYear: '',
          description: '',
        }}
        onChange={(similarProjects) => edit({ similarProjects })}
        cells={(row, set, i) => [
          <Input
            key="name"
            aria-label={`Similar project ${i + 1} name`}
            value={row.name}
            disabled={!canEdit}
            onChange={(e) => set({ name: e.target.value })}
          />,
          <Input
            key="client"
            aria-label={`Similar project ${i + 1} client`}
            value={row.client}
            disabled={!canEdit}
            onChange={(e) => set({ client: e.target.value })}
          />,
          <Input
            key="value"
            aria-label={`Similar project ${i + 1} value`}
            inputMode="decimal"
            value={row.value}
            disabled={!canEdit}
            onChange={(e) => set({ value: e.target.value })}
          />,
          <Input
            key="year"
            aria-label={`Similar project ${i + 1} completed year`}
            inputMode="numeric"
            value={row.completedYear}
            placeholder="2024"
            disabled={!canEdit}
            onChange={(e) => set({ completedYear: e.target.value })}
          />,
          <Input
            key="description"
            aria-label={`Similar project ${i + 1} description`}
            value={row.description}
            disabled={!canEdit}
            onChange={(e) => set({ description: e.target.value })}
          />,
        ]}
      />

      <RowSection
        title="Equipment"
        description="Plant and machinery the company owns or can deploy."
        headers={['Name', 'Quantity', 'Details']}
        rows={form.equipment}
        canEdit={canEdit}
        empty={{ name: '', quantity: '', details: '' }}
        onChange={(equipment) => edit({ equipment })}
        cells={(row, set, i) => [
          <Input
            key="name"
            aria-label={`Equipment row ${i + 1} name`}
            value={row.name}
            disabled={!canEdit}
            onChange={(e) => set({ name: e.target.value })}
          />,
          <Input
            key="quantity"
            aria-label={`Equipment row ${i + 1} quantity`}
            inputMode="numeric"
            value={row.quantity}
            disabled={!canEdit}
            onChange={(e) => set({ quantity: e.target.value })}
          />,
          <Input
            key="details"
            aria-label={`Equipment row ${i + 1} details`}
            value={row.details}
            disabled={!canEdit}
            onChange={(e) => set({ details: e.target.value })}
          />,
        ]}
      />

      <RowSection
        title="Personnel"
        description="Key staff a tender may ask for, with qualification and years of experience."
        headers={['Role', 'Name', 'Qualification', 'Experience (years)']}
        rows={form.personnel}
        canEdit={canEdit}
        empty={{ role: '', name: '', qualification: '', experienceYears: '' }}
        onChange={(personnel) => edit({ personnel })}
        cells={(row, set, i) => [
          <Input
            key="role"
            aria-label={`Personnel row ${i + 1} role`}
            value={row.role}
            disabled={!canEdit}
            onChange={(e) => set({ role: e.target.value })}
          />,
          <Input
            key="name"
            aria-label={`Personnel row ${i + 1} name`}
            value={row.name}
            disabled={!canEdit}
            onChange={(e) => set({ name: e.target.value })}
          />,
          <Input
            key="qualification"
            aria-label={`Personnel row ${i + 1} qualification`}
            value={row.qualification}
            disabled={!canEdit}
            onChange={(e) => set({ qualification: e.target.value })}
          />,
          <Input
            key="experience"
            aria-label={`Personnel row ${i + 1} experience`}
            inputMode="numeric"
            value={row.experienceYears}
            disabled={!canEdit}
            onChange={(e) => set({ experienceYears: e.target.value })}
          />,
        ]}
      />

      {canEdit && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-3">
            <Button type="submit" disabled={save.isPending}>
              {save.isPending && <Loader2 className="size-4 animate-spin" />}
              Save the profile
            </Button>
            {saved && (
              <span role="status" className="text-sm">
                Saved.
              </span>
            )}
          </div>
          {problem && (
            <p role="alert" className="text-destructive text-sm">
              {problem}
            </p>
          )}
          {save.isError && <ErrorLine error={save.error} />}
        </div>
      )}
    </form>
  );
}

/** One list of the profile as an editable table: add a row, change it, remove it. */
function RowSection<Row extends Record<string, string>>({
  title,
  description,
  headers,
  rows,
  canEdit,
  empty,
  onChange,
  cells,
}: {
  title: string;
  description: string;
  headers: string[];
  rows: Row[];
  canEdit: boolean;
  empty: Row;
  onChange: (rows: Row[]) => void;
  cells: (
    row: Row,
    set: (patch: Partial<Row>) => void,
    index: number
  ) => ReactNode[];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {rows.length === 0 ? (
          <p className="text-muted-foreground rounded-lg border border-dashed px-4 py-6 text-center text-sm">
            None entered.
          </p>
        ) : (
          <RegisterTable headers={canEdit ? [...headers, ''] : headers}>
            {rows.map((row, i) => (
              <tr key={i} className="border-t">
                {cells(
                  row,
                  (patch) =>
                    onChange(
                      rows.map((r, j) => (j === i ? { ...r, ...patch } : r))
                    ),
                  i
                ).map((cell, c) => (
                  <td key={c} className={CELL}>
                    {cell}
                  </td>
                ))}
                {canEdit && (
                  <td className={CELL}>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      aria-label={`Remove ${title.toLowerCase()} row ${i + 1}`}
                      onClick={() => onChange(rows.filter((_, j) => j !== i))}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </td>
                )}
              </tr>
            ))}
          </RegisterTable>
        )}
        {canEdit && (
          <div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => onChange([...rows, { ...empty }])}
            >
              <Plus className="size-4" />
              Add a row to {title.toLowerCase()}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

type UploadState =
  | { phase: 'idle' }
  | { phase: 'uploading'; fileName: string; percent: number }
  | { phase: 'error'; message: string };

/** The evidence files behind the profile: list, open, add and remove. */
function EvidenceFiles({
  evidence,
  canEdit,
}: {
  evidence: CompanyEvidence[];
  canEdit: boolean;
}) {
  const presign = usePresignCompanyEvidence();
  const register = useRegisterCompanyEvidence();
  const remove = useDeleteCompanyEvidence();
  const input = useRef<HTMLInputElement>(null);
  const [section, setSection] = useState<EvidenceSection>('TURNOVER');
  const [label, setLabel] = useState('');
  const [state, setState] = useState<UploadState>({ phase: 'idle' });
  const [openError, setOpenError] = useState<unknown>(null);

  const upload = async (file: File) => {
    setState({ phase: 'uploading', fileName: file.name, percent: 0 });
    try {
      const slot = await presign.mutateAsync({
        section,
        fileName: file.name,
        fileSize: file.size,
        contentType: file.type || undefined,
        label: label.trim() || undefined,
      });
      await attachmentService.putToStorage(
        slot.upload.url,
        file,
        slot.upload.contentType,
        (progress) =>
          setState({
            phase: 'uploading',
            fileName: file.name,
            percent: progress.percent ?? 0,
          })
      );
      await register.mutateAsync({
        evidenceId: slot.evidenceId,
        key: slot.upload.key,
      });
      setLabel('');
      setState({ phase: 'idle' });
    } catch (error) {
      setState({
        phase: 'error',
        message: `${file.name}: ${getErrorMessage(error)}`,
      });
    }
  };

  // The tab is opened inside the click, before the link is fetched: a tab
  // opened after an await has lost the user gesture and is blocked as a popup.
  const open = async (evidenceId: string) => {
    setOpenError(null);
    const tab = globalThis.open('', '_blank');
    if (tab) tab.opener = null;
    try {
      const link =
        await documentIngestionService.getCompanyEvidenceDownloadUrl(
          evidenceId
        );
      if (tab) tab.location.href = link.url;
      else globalThis.open(link.url, '_blank', 'noopener,noreferrer');
    } catch (error) {
      tab?.close();
      setOpenError(error);
    }
  };

  const shown = evidence.filter((e) => e.uploaded);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Evidence files</CardTitle>
        <CardDescription>
          Certificates and registers behind the profile, such as an
          auditor&apos;s turnover certificate or a completion certificate. Each
          is shown in the compliance matrix beside the rows of its section.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {shown.length === 0 ? (
          <EmptyState
            size="compact"
            icon={Upload}
            title="No files yet"
            description="Add the certificates and registers that prove the figures above."
          />
        ) : (
          <RegisterTable
            headers={['Section', 'Label', 'File', 'Size', '']}
            testId="company-evidence"
          >
            {shown.map((e) => (
              <tr key={e.id} className="border-t">
                <td className={CELL}>{evidenceSectionLabels[e.section]}</td>
                <td className={CELL}>{e.label ?? ''}</td>
                <td className={CELL}>{e.fileName}</td>
                <td className={CELL}>{formatBytes(e.sizeBytes)}</td>
                <td className={`${CELL} whitespace-nowrap`}>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label={`Open ${e.fileName}`}
                    onClick={() => void open(e.id)}
                  >
                    <Download className="size-4" />
                  </Button>
                  {canEdit && (
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      aria-label={`Remove ${e.fileName}`}
                      disabled={remove.isPending}
                      onClick={() => remove.mutate(e.id)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </RegisterTable>
        )}
        {openError !== null && <ErrorLine error={openError} />}
        {remove.isError && <ErrorLine error={remove.error} />}
        {canEdit && (
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex flex-col gap-1">
              <Label htmlFor="evidence-section">Section</Label>
              <Select
                value={String(section ?? '')}
                onValueChange={(nextValue) =>
                  setSection(nextValue as EvidenceSection)
                }
              >
                <SelectTrigger id="evidence-section" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {EVIDENCE_SECTIONS.map((s) => (
                    <SelectItem key={s} value={String(s)}>
                      {evidenceSectionLabels[s]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex min-w-56 flex-col gap-1">
              <Label htmlFor="evidence-label">Label</Label>
              <Input
                id="evidence-label"
                value={label}
                maxLength={300}
                placeholder="Optional"
                onChange={(event) => setLabel(event.target.value)}
              />
            </div>
            <input
              ref={input}
              type="file"
              accept={EVIDENCE_ACCEPT}
              className="hidden"
              aria-label="Evidence file"
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = '';
                if (file) void upload(file);
              }}
            />
            <Button
              type="button"
              variant="outline"
              disabled={state.phase === 'uploading'}
              onClick={() => input.current?.click()}
            >
              {state.phase === 'uploading' ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Upload className="size-4" />
              )}
              Upload a file
            </Button>
          </div>
        )}
        {state.phase === 'uploading' && (
          <p className="text-sm">
            Uploading {state.fileName}: {Math.round(state.percent)}%
          </p>
        )}
        {state.phase === 'error' && (
          <p role="alert" className="text-destructive text-sm">
            {state.message}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
