'use client';

import { useState } from 'react';
import {
  Loader2,
  Shield,
  Plus,
  Pencil,
  Trash2,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
} from 'lucide-react';
import {
  EmptyState,
  ErrorState,
  FilterBar,
  FilterField,
  ListSkeleton,
} from '@/components/common';
import { Card } from '@/components/shadcn/card';
import { StatTile, StatTileGrid } from '@/components/shared/stat-tiles';
import { Button } from '@/components/shadcn/button';
import { Badge } from '@/components/shadcn/badge';
import { Input } from '@/components/shadcn/input';
import { DatePicker } from '@/components/shadcn/date-picker';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/shadcn/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/shadcn/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/shadcn/alert-dialog';
import { Label } from '@/components/shadcn/label';
import { Textarea } from '@/components/shadcn/textarea';
import { Separator } from '@/components/shadcn/separator';
import { todayForDateInput } from '@/lib/utils/date-utils';
import { toast } from '@/lib/styles/toast-styles';
import { getErrorMessage, getErrorTitle } from '@tornotron/echno-core';
import {
  useCreateRisk,
  useDeleteRisk,
  useUpdateRisk,
} from '@tornotron/echno-core/risk/hooks';
import { SubcategoryField } from '@/components/common/form/subcategory-field';
import {
  Risk,
  RiskRequest,
  RiskStatus,
  RiskProbability,
  RiskImpact,
  RiskResponseType,
  PROBABILITY_LABELS,
  IMPACT_LABELS,
  RISK_CATEGORY_LABELS,
  RISK_CATEGORY_DESCRIPTIONS,
  RISK_CATEGORIES,
  isRiskCategory,
  riskCategoryLabel,
  RISK_STATUS_LABELS,
  RISK_RESPONSE_LABELS,
  calcRiskScore,
  getRiskScoreBadgeClass,
  getRiskScoreLabel,
  RISK_SUBCATEGORIES,
} from '@/types/risk';

// ─── Form data ────────────────────────────────────────────────────────────────

/** What the form edits: every field as the inputs hold it. */
interface RiskFormData {
  title: string;
  description: string;
  /** A category code; an older risk may still carry one from the generic list. */
  category: string;
  /** Sub-category as text, standard or typed in; empty for none. */
  subCategory: string;
  status: RiskStatus;
  owner: string;
  probability: RiskProbability;
  impact: RiskImpact;
  residualProbability: RiskProbability;
  residualImpact: RiskImpact;
  responseType: RiskResponseType;
  contingencyPlan: string;
  identifiedDate: string;
  reviewDate: string;
  closedDate?: string;
  costImpact?: number;
  scheduleImpact?: number;
}

function blankForm(): RiskFormData {
  const today = todayForDateInput();
  return {
    title: '',
    description: '',
    category: 'schedule-planning',
    subCategory: '',
    status: 'identified',
    owner: '',
    probability: 'medium',
    impact: 'moderate',
    residualProbability: 'low',
    residualImpact: 'minor',
    responseType: 'mitigate',
    contingencyPlan: '',
    identifiedDate: today,
    reviewDate: today,
  };
}

function formFromRisk(risk: Risk): RiskFormData {
  return {
    title: risk.title,
    description: risk.description ?? '',
    category: risk.category,
    subCategory: risk.subCategory ?? '',
    status: risk.status,
    owner: risk.owner ?? '',
    probability: risk.probability,
    impact: risk.impact,
    residualProbability: risk.residualProbability,
    residualImpact: risk.residualImpact,
    responseType: risk.responseType,
    contingencyPlan: risk.contingencyPlan ?? '',
    identifiedDate: risk.identifiedDate ?? '',
    reviewDate: risk.reviewDate ?? '',
    closedDate: risk.closedDate,
    costImpact: risk.costImpact,
    scheduleImpact: risk.scheduleImpact,
  };
}

function optional(value: string): string | undefined {
  const trimmed = value.trim();
  return trimmed === '' ? undefined : trimmed;
}

/** The request for a save. On an edit, `version` lets the server refuse a stale one. */
export function riskRequestFromForm(
  form: RiskFormData,
  version?: number
): RiskRequest {
  return {
    title: form.title.trim(),
    description: optional(form.description),
    category: form.category,
    subCategory: optional(form.subCategory),
    status: form.status,
    owner: optional(form.owner),
    probability: form.probability,
    impact: form.impact,
    residualProbability: form.residualProbability,
    residualImpact: form.residualImpact,
    responseType: form.responseType,
    contingencyPlan: optional(form.contingencyPlan),
    identifiedDate: optional(form.identifiedDate),
    reviewDate: optional(form.reviewDate),
    closedDate: form.closedDate || undefined,
    costImpact: form.costImpact,
    scheduleImpact: form.scheduleImpact,
    version,
  };
}

// ─── Risk Form Dialog ─────────────────────────────────────────────────────────

interface RiskFormDialogProps {
  open: boolean;
  onClose: () => void;
  /** Saves the risk; resolves true when it was saved, so the dialog closes. */
  onSave: (data: RiskFormData) => Promise<boolean>;
  initial?: RiskFormData;
  title: string;
}

function RiskFormDialog({
  open,
  onClose,
  onSave,
  initial,
  title,
}: RiskFormDialogProps) {
  const [form, setForm] = useState<RiskFormData>(initial ?? blankForm());
  const [saving, setSaving] = useState(false);
  const subcategoryOptions = isRiskCategory(form.category)
    ? RISK_SUBCATEGORIES[form.category]
    : [];

  const set = <K extends keyof RiskFormData>(key: K, value: RiskFormData[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const previewScore = calcRiskScore(form.probability, form.impact);
  const residualPreview = calcRiskScore(
    form.residualProbability,
    form.residualImpact
  );

  const handleSave = async () => {
    if (!form.title.trim() || saving) return;
    setSaving(true);
    try {
      if (await onSave(form)) {
        // A dialog for a new risk stays mounted, so it starts the next one blank.
        if (!initial) setForm(blankForm());
        onClose();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-orange-500" />
            {title}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Title & Description */}
          <div className="space-y-2">
            <Label>Title *</Label>
            <Input
              aria-label="Title"
              value={form.title}
              onChange={(e) => set('title', e.target.value)}
              placeholder="Brief risk title"
            />
          </div>
          <div className="space-y-2">
            <Label>Description</Label>
            <Textarea
              aria-label="Description"
              value={form.description}
              onChange={(e) => set('description', e.target.value)}
              placeholder="Describe the risk in detail"
              rows={3}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Category</Label>
              <Select
                value={isRiskCategory(form.category) ? form.category : ''}
                onValueChange={(v) =>
                  // A sub-category belongs to its category, so a new category starts without one.
                  setForm((prev) => ({
                    ...prev,
                    category: v,
                    subCategory: v === prev.category ? prev.subCategory : '',
                  }))
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue
                    placeholder={`${riskCategoryLabel(form.category)} (choose a new category)`}
                  />
                </SelectTrigger>
                <SelectContent>
                  {RISK_CATEGORIES.map((k) => (
                    <SelectItem key={k} value={k}>
                      {RISK_CATEGORY_LABELS[k]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {isRiskCategory(form.category) && (
                <p className="text-muted-foreground text-xs">
                  {RISK_CATEGORY_DESCRIPTIONS[form.category]}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label>Status</Label>
              <Select
                value={form.status}
                onValueChange={(v) => set('status', v as RiskStatus)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(RISK_STATUS_LABELS) as RiskStatus[]).map(
                    (k) => (
                      <SelectItem key={k} value={k}>
                        {RISK_STATUS_LABELS[k]}
                      </SelectItem>
                    )
                  )}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="risk-subcategory">Sub-category</Label>
            <SubcategoryField
              key={form.category}
              id="risk-subcategory"
              value={form.subCategory}
              onChange={(subCategory) => set('subCategory', subCategory)}
              options={subcategoryOptions}
            />
          </div>

          <div className="space-y-2">
            <Label>Risk Owner</Label>
            <Input
              aria-label="Risk Owner"
              value={form.owner}
              onChange={(e) => set('owner', e.target.value)}
              placeholder="Name of responsible person"
            />
          </div>

          <Separator />

          {/* Probability × Impact */}
          <div>
            <p className="mb-3 text-sm font-semibold text-zinc-700 dark:text-zinc-300">
              Risk Assessment
            </p>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Probability</Label>
                <Select
                  value={form.probability}
                  onValueChange={(v) =>
                    set('probability', v as RiskProbability)
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(PROBABILITY_LABELS) as RiskProbability[]).map(
                      (k) => (
                        <SelectItem key={k} value={k}>
                          {PROBABILITY_LABELS[k]}
                        </SelectItem>
                      )
                    )}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Impact</Label>
                <Select
                  value={form.impact}
                  onValueChange={(v) => set('impact', v as RiskImpact)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(IMPACT_LABELS) as RiskImpact[]).map((k) => (
                      <SelectItem key={k} value={k}>
                        {IMPACT_LABELS[k]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="mt-2 flex items-center gap-2 text-sm">
              <span className="text-zinc-500">Risk score:</span>
              <span
                className={`rounded px-2 py-0.5 text-xs font-bold ${getRiskScoreBadgeClass(previewScore)}`}
              >
                {previewScore} – {getRiskScoreLabel(previewScore)}
              </span>
            </div>
          </div>

          <Separator />

          {/* Residual risk */}
          <div>
            <p className="mb-3 text-sm font-semibold text-zinc-700 dark:text-zinc-300">
              Residual Risk (after response)
            </p>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Residual Probability</Label>
                <Select
                  value={form.residualProbability}
                  onValueChange={(v) =>
                    set('residualProbability', v as RiskProbability)
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(PROBABILITY_LABELS) as RiskProbability[]).map(
                      (k) => (
                        <SelectItem key={k} value={k}>
                          {PROBABILITY_LABELS[k]}
                        </SelectItem>
                      )
                    )}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Residual Impact</Label>
                <Select
                  value={form.residualImpact}
                  onValueChange={(v) => set('residualImpact', v as RiskImpact)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(IMPACT_LABELS) as RiskImpact[]).map((k) => (
                      <SelectItem key={k} value={k}>
                        {IMPACT_LABELS[k]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="mt-2 flex items-center gap-2 text-sm">
              <span className="text-zinc-500">Residual score:</span>
              <span
                className={`rounded px-2 py-0.5 text-xs font-bold ${getRiskScoreBadgeClass(residualPreview)}`}
              >
                {residualPreview} – {getRiskScoreLabel(residualPreview)}
              </span>
            </div>
          </div>

          <Separator />

          {/* Response */}
          <div className="space-y-2">
            <Label>Response Type</Label>
            <Select
              value={form.responseType}
              onValueChange={(v) => set('responseType', v as RiskResponseType)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(RISK_RESPONSE_LABELS) as RiskResponseType[]).map(
                  (k) => (
                    <SelectItem key={k} value={k}>
                      {RISK_RESPONSE_LABELS[k]}
                    </SelectItem>
                  )
                )}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Contingency Plan</Label>
            <Textarea
              aria-label="Contingency Plan"
              value={form.contingencyPlan ?? ''}
              onChange={(e) => set('contingencyPlan', e.target.value)}
              placeholder="Describe the contingency plan if this risk occurs"
              rows={2}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Identified Date</Label>
              <DatePicker
                aria-label="Identified Date"
                value={form.identifiedDate}
                onChange={(next) => set('identifiedDate', next)}
              />
            </div>
            <div className="space-y-2">
              <Label>Review Date</Label>
              <DatePicker
                aria-label="Review Date"
                value={form.reviewDate}
                onChange={(next) => set('reviewDate', next)}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Cost Impact (optional)</Label>
              <Input
                aria-label="Cost Impact (optional)"
                type="number"
                prefix="₹"
                value={form.costImpact ?? ''}
                onChange={(e) =>
                  set(
                    'costImpact',
                    e.target.value ? Number(e.target.value) : undefined
                  )
                }
                placeholder="Estimated cost if occurs"
              />
            </div>
            <div className="space-y-2">
              <Label>Schedule Impact (days)</Label>
              <Input
                aria-label="Schedule Impact (days)"
                type="number"
                suffix="days"
                value={form.scheduleImpact ?? ''}
                onChange={(e) =>
                  set(
                    'scheduleImpact',
                    e.target.value ? Number(e.target.value) : undefined
                  )
                }
                placeholder="Potential delay in days"
              />
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={!form.title.trim() || saving}>
            {saving && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
            Save Risk
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Risk Row ─────────────────────────────────────────────────────────────────

interface RiskRowProps {
  risk: Risk;
  /** Whether the viewer may edit this risk (`compliance:edit`). */
  canEdit: boolean;
  /** Whether the viewer may delete this risk (`compliance:delete`). */
  canDelete: boolean;
  /** True while this risk's delete is in flight, so it cannot be sent twice. */
  deleting?: boolean;
  onEdit: (risk: Risk) => void;
  onDelete: (id: string) => void;
}

function RiskRow({
  risk,
  canEdit,
  canDelete,
  deleting = false,
  onEdit,
  onDelete,
}: RiskRowProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="rounded-lg border border-zinc-200 dark:border-zinc-800">
      <div className="flex items-center gap-3 px-5 py-3">
        <button
          aria-label="Toggle details"
          onClick={() => setExpanded((v) => !v)}
          className="hover:text-muted-foreground shrink-0 text-zinc-400"
        >
          {expanded ? (
            <ChevronUp className="h-4 w-4" />
          ) : (
            <ChevronDown className="h-4 w-4" />
          )}
        </button>

        <span className="w-16 shrink-0 font-mono text-xs font-bold text-zinc-500">
          {risk.riskId}
        </span>

        <span className="flex-1 text-sm font-medium text-zinc-900 dark:text-zinc-100">
          {risk.title}
        </span>

        <div className="flex shrink-0 items-center gap-2">
          <Badge
            variant="outline"
            className="hidden text-xs sm:inline-flex"
            title={risk.subCategory}
          >
            {riskCategoryLabel(risk.category)}
          </Badge>
          <span
            className={`rounded px-1.5 py-0.5 text-xs font-bold ${getRiskScoreBadgeClass(risk.riskScore)}`}
          >
            {risk.riskScore}
          </span>
          <Badge
            variant="outline"
            className={`text-xs ${
              risk.status === 'closed' || risk.status === 'mitigated'
                ? 'border-green-200 text-green-700 dark:border-green-800 dark:text-green-400'
                : risk.status === 'occurred'
                  ? 'border-red-200 text-red-700 dark:border-red-800 dark:text-red-400'
                  : 'border-zinc-200 text-zinc-600'
            }`}
          >
            {RISK_STATUS_LABELS[risk.status]}
          </Badge>

          {canEdit && (
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              aria-label={`Edit ${risk.riskId}`}
              onClick={() => onEdit(risk)}
            >
              <Pencil className="h-3.5 w-3.5" />
            </Button>
          )}
          {canDelete && (
            <>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-red-500 hover:text-red-700"
                aria-label={`Delete ${risk.riskId}`}
                disabled={deleting}
                onClick={() => onDelete(risk.id)}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </>
          )}
        </div>
      </div>

      {expanded && (
        <div className="border-t border-zinc-100 px-5 py-3 dark:border-zinc-800">
          <div className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
            {risk.description && (
              <div className="sm:col-span-2">
                <span className="font-medium text-zinc-500">Description: </span>
                <span className="text-zinc-700 dark:text-zinc-300">
                  {risk.description}
                </span>
              </div>
            )}
            <div className="sm:col-span-2">
              <span className="font-medium text-zinc-500">Category: </span>
              <span className="text-zinc-700 dark:text-zinc-300">
                {riskCategoryLabel(risk.category)}
                {risk.subCategory && ` / ${risk.subCategory}`}
              </span>
            </div>
            <div>
              <span className="font-medium text-zinc-500">Owner: </span>
              <span className="text-zinc-700 dark:text-zinc-300">
                {risk.owner || '—'}
              </span>
            </div>
            <div>
              <span className="font-medium text-zinc-500">Response: </span>
              <span className="text-zinc-700 dark:text-zinc-300">
                {RISK_RESPONSE_LABELS[risk.responseType]}
              </span>
            </div>
            <div>
              <span className="font-medium text-zinc-500">Probability: </span>
              <span className="text-zinc-700 dark:text-zinc-300">
                {PROBABILITY_LABELS[risk.probability]}
              </span>
            </div>
            <div>
              <span className="font-medium text-zinc-500">Impact: </span>
              <span className="text-zinc-700 dark:text-zinc-300">
                {IMPACT_LABELS[risk.impact]}
              </span>
            </div>
            <div>
              <span className="font-medium text-zinc-500">
                Residual Score:{' '}
              </span>
              <span
                className={`rounded px-1.5 py-0.5 text-xs font-bold ${getRiskScoreBadgeClass(risk.residualScore)}`}
              >
                {risk.residualScore} ({getRiskScoreLabel(risk.residualScore)})
              </span>
            </div>
            {risk.contingencyPlan && (
              <div className="sm:col-span-2">
                <span className="font-medium text-zinc-500">Contingency: </span>
                <span className="text-zinc-700 dark:text-zinc-300">
                  {risk.contingencyPlan}
                </span>
              </div>
            )}
            {(risk.costImpact !== undefined ||
              risk.scheduleImpact !== undefined) && (
              <div className="flex gap-4 sm:col-span-2">
                {risk.costImpact !== undefined && (
                  <span>
                    <span className="font-medium text-zinc-500">
                      Cost impact:{' '}
                    </span>
                    <span className="text-zinc-700 dark:text-zinc-300">
                      {risk.costImpact.toLocaleString()}
                    </span>
                  </span>
                )}
                {risk.scheduleImpact !== undefined && (
                  <span>
                    <span className="font-medium text-zinc-500">
                      Schedule impact:{' '}
                    </span>
                    <span className="text-zinc-700 dark:text-zinc-300">
                      {risk.scheduleImpact} days
                    </span>
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── RiskRegister ─────────────────────────────────────────────────────────────

interface RiskRegisterProps {
  projectId: number;
  /** The project's register, from the server. */
  risks: Risk[];
  /** Whether the viewer may add risks (`compliance:create`). */
  canWrite: boolean;
  /** Whether the viewer may edit a risk; defaults to `canWrite`. */
  canEdit?: boolean;
  /** Whether the viewer may delete a risk; defaults to `canWrite`. */
  canDelete?: boolean;
  isLoading?: boolean;
  /** Set when the register could not be loaded; runs the request again. */
  onRetry?: () => void;
}

export function RiskRegister({
  projectId,
  risks,
  canWrite,
  canEdit = canWrite,
  canDelete = canWrite,
  isLoading = false,
  onRetry,
}: RiskRegisterProps) {
  const [filterStatus, setFilterStatus] = useState<RiskStatus | 'all'>('all');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [addOpen, setAddOpen] = useState(false);
  const [editRisk, setEditRisk] = useState<Risk | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const createRisk = useCreateRisk(projectId);
  const updateRisk = useUpdateRisk(projectId);
  const deleteRisk = useDeleteRisk(projectId);

  const handleAdd = async (data: RiskFormData): Promise<boolean> => {
    try {
      const created = await createRisk.mutateAsync(riskRequestFromForm(data));
      toast.success(`${created.riskId} added to the register`);
      return true;
    } catch (error) {
      toast.error(getErrorTitle(error, 'Failed to Save Risk'), {
        description: getErrorMessage(error),
      });
      return false;
    }
  };

  const handleEdit = async (data: RiskFormData): Promise<boolean> => {
    if (!editRisk) return false;
    try {
      await updateRisk.mutateAsync({
        riskId: editRisk.id,
        request: riskRequestFromForm(data, editRisk.version),
      });
      toast.success(`${editRisk.riskId} saved`);
      return true;
    } catch (error) {
      toast.error(getErrorTitle(error, 'Failed to Save Risk'), {
        description: getErrorMessage(error),
      });
      return false;
    }
  };

  const handleDelete = () => {
    if (!deleteId) return;
    const id = deleteId;
    setDeleteId(null);
    deleteRisk.mutate(id, {
      onError: (error) =>
        toast.error(getErrorTitle(error, 'Failed to Delete Risk'), {
          description: getErrorMessage(error),
        }),
    });
  };

  const filtered = risks.filter((r) => {
    if (filterStatus !== 'all' && r.status !== filterStatus) return false;
    if (filterCategory !== 'all' && r.category !== filterCategory) return false;
    return true;
  });

  const hasFilters = filterStatus !== 'all' || filterCategory !== 'all';
  const clearFilters = () => {
    setFilterStatus('all');
    setFilterCategory('all');
  };

  const criticalCount = risks.filter((r) => r.riskScore >= 17).length;
  const highCount = risks.filter(
    (r) => r.riskScore >= 10 && r.riskScore <= 16
  ).length;
  const openCount = risks.filter(
    (r) => r.status !== 'closed' && r.status !== 'mitigated'
  ).length;

  return (
    <div className="space-y-4">
      {/* Summary KPIs */}
      <StatTileGrid>
        <StatTile label="Total risks" value={risks.length} icon={Shield} />
        <StatTile
          label="Open"
          value={openCount}
          icon={AlertTriangle}
          tone="blue"
        />
        <StatTile
          label="High risk"
          value={highCount}
          icon={AlertTriangle}
          tone="amber"
        />
        <StatTile
          label="Critical"
          value={criticalCount}
          icon={AlertTriangle}
          tone="red"
        />
      </StatTileGrid>

      {/* Toolbar */}
      <FilterBar
        label="Risk filters"
        onClear={hasFilters ? clearFilters : undefined}
      >
        <FilterField label="Status" htmlFor="risk-filter-status">
          <Select
            value={filterStatus}
            onValueChange={(v) => setFilterStatus(v as RiskStatus | 'all')}
          >
            <SelectTrigger id="risk-filter-status" className="w-full">
              <SelectValue placeholder="All statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {(Object.keys(RISK_STATUS_LABELS) as RiskStatus[]).map((k) => (
                <SelectItem key={k} value={k}>
                  {RISK_STATUS_LABELS[k]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FilterField>

        <FilterField
          label="Category"
          htmlFor="risk-filter-category"
          className="sm:w-56"
        >
          <Select
            value={filterCategory}
            onValueChange={(v) => setFilterCategory(v)}
          >
            <SelectTrigger id="risk-filter-category" className="w-full">
              <SelectValue placeholder="All categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              {RISK_CATEGORIES.map((k) => (
                <SelectItem key={k} value={k}>
                  {RISK_CATEGORY_LABELS[k]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FilterField>

        {canWrite && (
          <div className="w-full sm:ml-auto sm:w-auto">
            <Button onClick={() => setAddOpen(true)} size="sm">
              <Plus className="mr-1.5 h-4 w-4" />
              Add Risk
            </Button>
          </div>
        )}
      </FilterBar>

      {/* Risk list */}
      {isLoading ? (
        <Card className="py-0">
          <ListSkeleton label="Loading risks" />
        </Card>
      ) : onRetry ? (
        <Card className="py-0">
          <ErrorState
            title="The risk register could not be loaded"
            onRetry={onRetry}
          />
        </Card>
      ) : filtered.length === 0 ? (
        <Card className="py-0">
          {risks.length === 0 ? (
            <EmptyState
              icon={Shield}
              title="No risks logged yet"
              description="Log what could delay the project, add cost or harm someone, with who owns it and how it will be handled."
              action={
                canWrite ? (
                  <Button size="sm" onClick={() => setAddOpen(true)}>
                    <Plus className="h-4 w-4" />
                    Add Risk
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <EmptyState
              icon={Shield}
              title="No risks match these filters"
              action={
                <Button variant="outline" size="sm" onClick={clearFilters}>
                  Clear filters
                </Button>
              }
            />
          )}
        </Card>
      ) : (
        <div className="space-y-2">
          {filtered.map((risk) => (
            <RiskRow
              key={risk.id}
              risk={risk}
              canEdit={canEdit}
              canDelete={canDelete}
              deleting={
                deleteRisk.isPending && deleteRisk.variables === risk.id
              }
              onEdit={setEditRisk}
              onDelete={setDeleteId}
            />
          ))}
        </div>
      )}

      {/* Add dialog */}
      <RiskFormDialog
        open={addOpen}
        title="Add Risk"
        onClose={() => setAddOpen(false)}
        onSave={handleAdd}
      />

      {/* Edit dialog */}
      {editRisk && (
        <RiskFormDialog
          open={!!editRisk}
          title={`Edit ${editRisk.riskId}`}
          initial={formFromRisk(editRisk)}
          onClose={() => setEditRisk(null)}
          onSave={handleEdit}
        />
      )}

      {/* Delete confirmation */}
      <AlertDialog
        open={!!deleteId}
        onOpenChange={(v) => !v && setDeleteId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Risk</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove the risk from the register. This
              action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-red-600 hover:bg-red-700"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
