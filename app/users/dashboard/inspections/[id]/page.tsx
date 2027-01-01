'use client';

import { SectionIcon } from '@/components/common/section-icon';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/shadcn/card';
import { Button } from '@/components/shadcn/button';
import { Badge } from '@/components/shadcn/badge';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/shadcn/tabs';
import { InspectionEventTimeline } from '@/features/inspections/components/inspection-event-timeline';
import { DefectReinspectionButton } from '@/features/inspections/components/reinspection-section';
import { AddObservationDialog } from '@/features/inspections/components/add-observation-dialog';
import { ComplianceObservationStatus } from '@/features/inspections/components/compliance-observation-status';
import { ObservationQueue } from '@/features/inspections/components/observation-queue';
import {
  Edit,
  MapPin,
  Calendar,
  User,
  Building2,
  FileText,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Clock,
  ListChecks,
  Thermometer,
  Cloud,
  Users,
  Sparkles,
  ShieldAlert,
  CircleSlash,
  Camera,
  ClipboardCheck,
} from 'lucide-react';
import {
  checklistProgress,
  isMissingRequiredPhoto,
} from '@tornotron/echno-core';
import { useRouter, useParams } from 'next/navigation';
import { useInspectionById } from '@/hooks/inspection';
import { useCan } from '@/hooks/use-can';
import {
  INSPECTION_EDIT_ACCESS,
  INSPECTION_READ_ACCESS,
} from '@/nav/access/roles';
import { InspectionReportButton } from '@/features/inspections/components/inspection-report-button';
import { SpatialBreadcrumb } from '@/components/shared/spatial-breadcrumb';
import { ShowInModelLink } from '@/components/shared/show-in-model-link';
import {
  DetailField,
  DetailFieldGrid,
  DetailSummary,
} from '@/components/shared/detail-summary';
import { StatTile, StatTileGrid } from '@/components/shared/stat-tiles';
import { useEmployees } from '@tornotron/echno-core/employee/hooks';
import { useProjects } from '@tornotron/echno-core/project/hooks';
import { routes } from '@/nav';
import Link from 'next/link';
import { employeeFilterHref } from '@/hooks/use-employee-filter';
import {
  InspectionStatus,
  InspectionResult,
  InspectionOrigin,
  CheckItemStatus,
  DefectStatus,
  inspectionStatusLabels,
  inspectionTypeLabels,
  inspectionResultLabels,
  checkItemStatusLabels,
  complianceRiskLevelLabels,
  complianceRiskLevelBadgeColors,
  compliancePhaseLabels,
  type InspectionCheckItem,
  type InspectionDefect,
} from '@/types/inspection';
import { format } from 'date-fns';
import { AccessGate } from '@/components/common/access-gate';
import { ClientRemarkItemType } from '@tornotron/echno-core/client-remarks/types';
import {
  AddClientRemarkButton,
  ClientRemarkBanner,
  HeldActions,
  useClientRemarkHold,
} from '@/components/shared/client-remarks';

/** States in which outcomes and photos can still be recorded on the run sheet. */
const RECORDABLE_STATUSES = new Set<InspectionStatus>([
  InspectionStatus.SUGGESTED,
  InspectionStatus.SCHEDULED,
  InspectionStatus.IN_PROGRESS,
]);

// Helper functions
const getStatusBadge = (status: InspectionStatus): string => {
  const colors: Record<InspectionStatus, string> = {
    [InspectionStatus.SCHEDULED]:
      'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
    [InspectionStatus.IN_PROGRESS]:
      'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',
    [InspectionStatus.COMPLETED]:
      'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
    [InspectionStatus.FAILED]:
      'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300',
    [InspectionStatus.PASSED]:
      'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
    [InspectionStatus.PASSED_WITH_REMARKS]:
      'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',
    [InspectionStatus.CANCELLED]:
      'bg-zinc-100 text-zinc-800 dark:bg-zinc-900 dark:text-zinc-300',
    [InspectionStatus.SUGGESTED]:
      'bg-violet-100 text-violet-800 dark:bg-violet-900 dark:text-violet-300',
  };
  return colors[status] || 'bg-zinc-100 text-zinc-800';
};

const getResultBadge = (result: InspectionResult): string => {
  const colors: Record<InspectionResult, string> = {
    [InspectionResult.PASSED]:
      'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
    [InspectionResult.FAILED]:
      'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300',
    [InspectionResult.PASSED_WITH_REMARKS]:
      'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',
    [InspectionResult.PENDING]:
      'bg-zinc-100 text-zinc-800 dark:bg-zinc-900 dark:text-zinc-300',
  };
  return colors[result] || 'bg-zinc-100 text-zinc-800';
};

const getCheckItemIcon = (status: CheckItemStatus) => {
  switch (status) {
    case CheckItemStatus.PASSED: {
      return <CheckCircle2 className="h-5 w-5 text-green-600" />;
    }
    case CheckItemStatus.FAILED: {
      return <XCircle className="h-5 w-5 text-red-600" />;
    }
    case CheckItemStatus.NOT_APPLICABLE: {
      return <div className="h-5 w-5 text-zinc-400">N/A</div>;
    }
    case CheckItemStatus.NOT_DONE: {
      return <CircleSlash className="h-5 w-5 text-amber-600" />;
    }
    default: {
      return <Clock className="h-5 w-5 text-zinc-400" />;
    }
  }
};

// Failed check points lead the checklist, then the ones still open, so the
// result of an inspection reads from the top. Order within each group is kept.
const CHECK_ITEM_ORDER: Record<string, number> = {
  [CheckItemStatus.FAILED]: 0,
  [CheckItemStatus.PENDING]: 1,
  [CheckItemStatus.NOT_DONE]: 2,
  [CheckItemStatus.PASSED]: 3,
  [CheckItemStatus.NOT_APPLICABLE]: 4,
};

function checklistResultsFirst(
  items: InspectionCheckItem[]
): InspectionCheckItem[] {
  return items.toSorted(
    (a, b) =>
      (CHECK_ITEM_ORDER[a.status] ?? 5) - (CHECK_ITEM_ORDER[b.status] ?? 5)
  );
}

interface CategoryRow {
  category: string;
  passed: number;
  failed: number;
  scored: number;
}

// Passed against scored (passed plus failed) per checklist category, in the
// order the categories first appear. Pending, not done and not applicable
// points are left out of the score, the same way the compliance figure is.
function complianceByCategory(items: InspectionCheckItem[]): CategoryRow[] {
  const rows = new Map<string, CategoryRow>();
  for (const item of items) {
    const category = item.category?.trim() || 'General';
    const row = rows.get(category) ?? {
      category,
      passed: 0,
      failed: 0,
      scored: 0,
    };
    if (item.status === CheckItemStatus.PASSED) {
      row.passed += 1;
      row.scored += 1;
    } else if (item.status === CheckItemStatus.FAILED) {
      row.failed += 1;
      row.scored += 1;
    }
    rows.set(category, row);
  }
  return [...rows.values()];
}

function scrollToSection(id: string) {
  document.querySelector(`#${id}`)?.scrollIntoView({ behavior: 'smooth' });
}

function InspectionDetailsPageContent() {
  const router = useRouter();
  const params = useParams();
  const { data: projects = [] } = useProjects();
  const { data: employees = [] } = useEmployees();
  const inspectionId = params.id as string;
  const { data: inspection, isLoading } = useInspectionById(inspectionId);
  // Editing and running both record through inspections:edit.
  const { allowed: canEdit } = useCan(INSPECTION_EDIT_ACCESS);
  const hold = useClientRemarkHold(
    ClientRemarkItemType.inspection,
    inspectionId
  );

  if (isLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-b-2 border-indigo-500"></div>
          <p className="text-zinc-600 dark:text-zinc-400">
            Loading inspection details...
          </p>
        </div>
      </div>
    );
  }

  if (!inspection) {
    return null;
  }

  const project = projects.find((p) => p.id === inspection.projectId);
  const inspector = employees.find((emp) => emp.id === inspection.inspectorId);
  const progress = checklistProgress(inspection.checkItems);
  const notDoneItems = inspection.checkItems.filter(
    (item) => item.status === CheckItemStatus.NOT_DONE
  );
  const failedItems = inspection.checkItems.filter(
    (item) => item.status === CheckItemStatus.FAILED
  );
  const openDefects = inspection.defects.filter(
    (defect) =>
      defect.status !== DefectStatus.RESOLVED &&
      defect.status !== DefectStatus.VERIFIED
  ).length;
  const evidenceCount =
    inspection.checkItems.reduce(
      (sum, item) => sum + (item.photos?.length ?? 0),
      0
    ) +
    inspection.defects.reduce(
      (sum, defect) => sum + (defect.photos?.length ?? 0),
      0
    );
  const categoryRows = complianceByCategory(inspection.checkItems);
  const scheduledLabel = inspection.scheduledDate
    ? `${format(new Date(inspection.scheduledDate), 'PPP')}${
        inspection.scheduledTime ? ` at ${inspection.scheduledTime}` : ''
      }`
    : undefined;
  const compliance =
    inspection.totalCheckPoints > 0
      ? (inspection.passedCheckPoints / inspection.totalCheckPoints) * 100
      : 0;

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="page-panel flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-4">
            <SectionIcon />
            <div>
              <h1 className="page-title">{inspection.title}</h1>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-zinc-600 dark:text-zinc-400">
                <span>Inspection #{inspection.inspectionNumber}</span>
                {project && (
                  <>
                    <span>•</span>
                    <span className="font-medium">{project.projectName}</span>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <AddObservationDialog
            projectId={inspection.projectId}
            inspectionId={inspection.id}
          />
          <InspectionReportButton
            inspectionId={inspection.id}
            fileName={inspection.inspectionNumber}
          />
          <AddClientRemarkButton
            itemType={ClientRemarkItemType.inspection}
            itemId={inspection.id}
          />
          {canEdit && (
            <HeldActions message={hold.message}>
              <Button
                variant="outline"
                onClick={() =>
                  router.push(routes.inspections.detail(inspection.id).edit)
                }
              >
                <Edit className="mr-2 h-4 w-4" />
                Edit
              </Button>
              {/* The run sheet is where outcomes and photos are recorded, one
                  check point at a time, and where the inspection is completed. */}
              {RECORDABLE_STATUSES.has(inspection.status) &&
                inspection.checkItems.length > 0 && (
                  <Button asChild>
                    <Link href={routes.inspections.detail(inspection.id).run}>
                      <ClipboardCheck className="mr-2 h-4 w-4" />
                      Record results
                    </Link>
                  </Button>
                )}
            </HeldActions>
          )}
        </div>
      </div>

      <ClientRemarkBanner
        itemType={ClientRemarkItemType.inspection}
        open={hold.open}
        canEditItem={canEdit}
      />

      <Tabs defaultValue="overview" className="space-y-4 sm:space-y-6">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="observations">Observations</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
        </TabsList>

        <TabsContent value="observations">
          <Card>
            <CardHeader>
              <CardTitle>Observations</CardTitle>
              <CardDescription>
                What was recorded on this inspection, by a person or a device,
                and what each became.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ObservationQueue
                projectId={inspection.projectId}
                inspectionId={inspection.id}
                initialStatus="ALL"
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="overview" className="space-y-4 sm:space-y-6">
          {/* Status Overview */}
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-3">
                  <Badge className={getStatusBadge(inspection.status)}>
                    {inspectionStatusLabels[inspection.status]}
                  </Badge>
                  {inspection.result && (
                    <Badge className={getResultBadge(inspection.result)}>
                      {inspectionResultLabels[inspection.result]}
                    </Badge>
                  )}
                  <Badge variant="outline">
                    {inspectionTypeLabels[inspection.type]}
                  </Badge>
                  {inspection.origin === InspectionOrigin.AI_GENERATED && (
                    <Badge className="bg-violet-100 text-violet-800 dark:bg-violet-900 dark:text-violet-300">
                      <Sparkles className="mr-1 h-3 w-3" />
                      AI-suggested
                    </Badge>
                  )}
                  {inspection.riskLevel && (
                    <Badge
                      className={
                        complianceRiskLevelBadgeColors[inspection.riskLevel]
                      }
                    >
                      {complianceRiskLevelLabels[inspection.riskLevel]} risk
                    </Badge>
                  )}
                  {inspection.compliancePhase && (
                    <Badge variant="outline">
                      {compliancePhaseLabels[inspection.compliancePhase]}
                    </Badge>
                  )}
                </div>
                {inspection.totalCheckPoints > 0 && (
                  <div className="text-right">
                    <div className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
                      {Math.round(compliance)}%
                    </div>
                    <div className="text-sm text-zinc-600 dark:text-zinc-400">
                      Compliance
                    </div>
                  </div>
                )}
              </div>
            </CardHeader>
          </Card>

          <DetailSummary
            title="Inspection details"
            data-testid="inspection-details"
            facts={[
              { label: 'Inspector', value: inspector?.name },
              { label: 'Scheduled', value: scheduledLabel },
              { label: 'Area', value: inspection.areaInspected },
              { label: 'Drawing', value: inspection.drawingReference },
            ]}
          >
            <DetailFieldGrid>
              <DetailField label="Project" icon={Building2}>
                {project?.projectName || 'Unknown Project'}
              </DetailField>
              <DetailField label="Location" icon={MapPin}>
                <SpatialBreadcrumb
                  path={inspection.spatialPath}
                  fallback={inspection.location || 'Not specified'}
                />
                <ShowInModelLink
                  projectId={inspection.projectId}
                  spatialNodeId={inspection.spatialNodeId}
                  className="ml-2"
                />
                {(inspection.spatialPath?.length ?? 0) > 0 &&
                  inspection.location && (
                    <div className="text-sm font-normal text-zinc-600 dark:text-zinc-400">
                      {inspection.location}
                    </div>
                  )}
              </DetailField>
              {inspection.areaInspected && (
                <DetailField label="Area Inspected" icon={FileText}>
                  {inspection.areaInspected}
                </DetailField>
              )}
              <DetailField label="Scheduled Date" icon={Calendar}>
                {scheduledLabel ?? 'Not scheduled'}
              </DetailField>
              <DetailField label="Inspector" icon={User}>
                {inspection.inspectorId ? (
                  <Link
                    href={employeeFilterHref(
                      routes.inspections.href,
                      inspection.inspectorId,
                      'inspector'
                    )}
                    className="hover:underline"
                  >
                    {inspector?.name || 'Unknown Inspector'}
                  </Link>
                ) : (
                  (inspector?.name ?? 'Unknown Inspector')
                )}
              </DetailField>
              {inspection.drawingReference && (
                <DetailField label="Drawing Reference" icon={FileText}>
                  {inspection.drawingReference}
                </DetailField>
              )}
              {inspection.clientRepresentative && (
                <DetailField label="Client Representative" icon={User}>
                  {inspection.clientRepresentative}
                </DetailField>
              )}
              {inspection.attendees.length > 0 && (
                <DetailField label="Attendees" icon={Users}>
                  {inspection.attendees.join(', ')}
                </DetailField>
              )}
              {inspection.weatherConditions && (
                <DetailField label="Weather" icon={Cloud}>
                  {inspection.weatherConditions}
                </DetailField>
              )}
              {inspection.temperature && (
                <DetailField label="Temperature" icon={Thermometer}>
                  {inspection.temperature}
                </DetailField>
              )}
              {inspection.createdAt && (
                <DetailField label="Created" icon={Clock}>
                  {format(new Date(inspection.createdAt), 'PPp')}
                </DetailField>
              )}
              {inspection.updatedAt && (
                <DetailField label="Last Updated" icon={Clock}>
                  {format(new Date(inspection.updatedAt), 'PPp')}
                </DetailField>
              )}
            </DetailFieldGrid>
          </DetailSummary>

          {/* The result in one look: each tile is a number someone opening
          the inspection acts on. */}
          <StatTileGrid>
            <StatTile
              label="Compliance"
              icon={CheckCircle2}
              tone={
                inspection.totalCheckPoints === 0
                  ? 'neutral'
                  : inspection.failedCheckPoints > 0
                    ? 'amber'
                    : 'green'
              }
              value={
                inspection.totalCheckPoints > 0
                  ? `${Math.round(compliance)}%`
                  : 'None'
              }
              hint={`${inspection.passedCheckPoints} passed of ${inspection.totalCheckPoints} checks`}
            />
            <StatTile
              label="Failed checks"
              icon={XCircle}
              tone={inspection.failedCheckPoints > 0 ? 'red' : 'neutral'}
              value={inspection.failedCheckPoints}
              onClick={() => scrollToSection('inspection-failed-checks')}
            />
            <StatTile
              label="Defects"
              icon={AlertTriangle}
              tone={openDefects > 0 ? 'red' : 'neutral'}
              value={inspection.defects.length}
              hint={`${openDefects} open`}
              onClick={() => scrollToSection('inspection-defects')}
            />
            <StatTile
              label="Not carried out"
              icon={CircleSlash}
              tone={notDoneItems.length > 0 ? 'amber' : 'neutral'}
              value={notDoneItems.length}
              onClick={
                notDoneItems.length > 0
                  ? () => scrollToSection('inspection-not-done')
                  : undefined
              }
            />
            <StatTile
              label="Pending checks"
              icon={Clock}
              tone={progress.pending > 0 ? 'blue' : 'neutral'}
              value={progress.pending}
              hint={`${progress.answered}/${progress.total} answered`}
            />
            <StatTile
              label="Evidence"
              icon={Camera}
              value={evidenceCount}
              hint="photos attached"
            />
          </StatTileGrid>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Failed check points, on their own, so the reason an inspection
            failed is the first list on the page. */}
            <Card id="inspection-failed-checks" className="scroll-mt-20">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <XCircle className="h-5 w-5 text-red-600" />
                  Failed checks ({failedItems.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                {failedItems.length === 0 ? (
                  <p className="text-sm text-zinc-600 dark:text-zinc-400">
                    No check point has failed.
                  </p>
                ) : (
                  <div className="divide-y">
                    {failedItems.map((item, index) => (
                      <div
                        key={item.id || index}
                        className="flex items-start justify-between gap-3 py-2 first:pt-0 last:pb-0"
                      >
                        <div className="min-w-0">
                          <div className="font-medium text-zinc-900 dark:text-zinc-100">
                            {item.checkPoint}
                          </div>
                          {item.remarks && (
                            <div className="text-sm text-zinc-600 dark:text-zinc-400">
                              {item.remarks}
                            </div>
                          )}
                        </div>
                        {item.category && (
                          <Badge variant="outline" className="shrink-0">
                            {item.category}
                          </Badge>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
            {/* Defects */}
            <Card id="inspection-defects" className="scroll-mt-20">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-red-600" />
                  Defects ({inspection.defects.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                {inspection.defects.length === 0 && (
                  <p className="text-sm text-zinc-600 dark:text-zinc-400">
                    No defects recorded.
                  </p>
                )}
                <div className="space-y-3">
                  {inspection.defects.map(
                    (defect: InspectionDefect, index: number) => (
                      <div
                        key={defect.id || index}
                        className="rounded-lg border border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1">
                            <div className="font-medium text-zinc-900 dark:text-zinc-100">
                              {defect.description}
                            </div>
                            {(defect.spatialPath?.length ?? 0) > 0 && (
                              <div className="mt-1 flex flex-wrap items-center gap-2">
                                <SpatialBreadcrumb path={defect.spatialPath} />
                                <ShowInModelLink
                                  projectId={inspection.projectId}
                                  spatialNodeId={defect.spatialNodeId}
                                />
                              </div>
                            )}
                            {defect.location && (
                              <div className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                                Location: {defect.location}
                              </div>
                            )}
                            {defect.correctiveAction && (
                              <div className="mt-2 text-sm text-zinc-700 dark:text-zinc-300">
                                <strong>Corrective Action:</strong>{' '}
                                {defect.correctiveAction}
                              </div>
                            )}
                            {/*
                          A resolved defect with no NCR is re-checked
                          through its own reinspection; the backend only
                          accepts the schedule from `resolved`.
                        */}
                            {defect.id &&
                              defect.status === DefectStatus.RESOLVED && (
                                <div className="mt-3">
                                  <DefectReinspectionButton
                                    defectId={defect.id}
                                    label={`defect "${defect.description}"`}
                                  />
                                </div>
                              )}
                          </div>
                          {defect.severity && (
                            <Badge
                              variant="outline"
                              className={
                                defect.severity === 'critical'
                                  ? 'border-red-600 text-red-600'
                                  : defect.severity === 'major'
                                    ? 'border-orange-600 text-orange-600'
                                    : 'border-yellow-600 text-yellow-600'
                              }
                            >
                              {defect.severity}
                            </Badge>
                          )}
                        </div>
                      </div>
                    )
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* AI Compliance Analysis (AI-generated compliance inspections only) */}
          {inspection.origin === InspectionOrigin.AI_GENERATED && (
            <Card className="border-violet-200 dark:border-violet-900">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-violet-600" />
                  AI-suggested Compliance
                </CardTitle>
                <CardDescription>
                  This compliance was proposed by the AI compliance analysis.
                  Review it before acting on it.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-wrap items-center gap-3">
                  {inspection.riskLevel && (
                    <div className="flex items-center gap-2">
                      <ShieldAlert className="h-4 w-4 text-zinc-500" />
                      <span className="text-sm text-zinc-600 dark:text-zinc-400">
                        Risk level
                      </span>
                      <Badge
                        className={
                          complianceRiskLevelBadgeColors[inspection.riskLevel]
                        }
                      >
                        {complianceRiskLevelLabels[inspection.riskLevel]}
                      </Badge>
                    </div>
                  )}
                  {inspection.compliancePhase && (
                    <Badge variant="outline">
                      {compliancePhaseLabels[inspection.compliancePhase]}
                    </Badge>
                  )}
                </div>

                <div>
                  <div className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                    Observation
                  </div>
                  <div className="mt-1">
                    <ComplianceObservationStatus
                      projectId={inspection.projectId}
                      inspectionId={inspection.id}
                    />
                  </div>
                </div>

                {inspection.aiRationale && (
                  <div>
                    <div className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                      Rationale
                    </div>
                    <p className="mt-1 text-sm whitespace-pre-line text-zinc-600 dark:text-zinc-400">
                      {inspection.aiRationale}
                    </p>
                  </div>
                )}

                {inspection.resolutionOptions && (
                  <div>
                    <div className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                      Resolution options
                    </div>
                    <p className="mt-1 text-sm whitespace-pre-line text-zinc-600 dark:text-zinc-400">
                      {inspection.resolutionOptions}
                    </p>
                  </div>
                )}

                {inspection.complianceRuleRef && (
                  <div>
                    <div className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                      Reference
                    </div>
                    <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                      {inspection.complianceRuleRef}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Check points the inspector could not carry out. Ahead of the
          checklist, because an approver reads what was not done, and why,
          before the scores that leave it out. */}
          {notDoneItems.length > 0 && (
            <Card
              id="inspection-not-done"
              className="scroll-mt-20 border-amber-300 dark:border-amber-800"
              data-testid="not-done-items"
            >
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CircleSlash className="h-5 w-5 text-amber-600" />
                  Not carried out
                </CardTitle>
                <CardDescription>
                  {notDoneItems.length === 1
                    ? '1 check point was marked not done'
                    : `${notDoneItems.length} check points were marked not done`}{' '}
                  and submitted with a remark in place of a result. They count
                  as neither passed nor failed.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {notDoneItems.map(
                    (item: InspectionCheckItem, index: number) => (
                      <div
                        key={item.id || index}
                        className="rounded-lg border border-amber-200 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950"
                      >
                        <div className="text-xs font-medium tracking-wide text-amber-800 uppercase dark:text-amber-300">
                          {item.category}
                        </div>
                        <div className="font-medium text-zinc-900 dark:text-zinc-100">
                          {item.checkPoint}
                        </div>
                        <div className="mt-1 text-sm text-zinc-700 dark:text-zinc-300">
                          {item.remarks?.trim() || 'No remark was recorded.'}
                        </div>
                      </div>
                    )
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="lg:col-span-2">
              {/* Check Items. Rendered even when there are none, because an
            inspection with no checkpoints is exactly the case where the user
            needs to be told they can add some. */}
              {inspection.checkItems.length === 0 ? (
                <Card>
                  <CardHeader>
                    <CardTitle>All check points</CardTitle>
                    <CardDescription>
                      The individual checks this inspection covers
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="rounded-lg border border-dashed py-8 text-center">
                      <ListChecks className="mx-auto mb-3 h-8 w-8 text-zinc-400" />
                      <p className="mb-4 text-sm text-zinc-600 dark:text-zinc-400">
                        No checkpoints have been added to this inspection yet.
                      </p>
                      <Button asChild variant="outline" size="sm">
                        <Link
                          href={routes.inspections.detail(inspection.id).edit}
                        >
                          Add checkpoints
                        </Link>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <Card>
                  <CardHeader>
                    <CardTitle>All check points</CardTitle>
                    <CardDescription>
                      {inspection.passedCheckPoints}/
                      {inspection.totalCheckPoints} items passed,{' '}
                      {progress.answered}/{progress.total} answered
                      {progress.pending > 0 &&
                        ` (${progress.pending} still pending, so this inspection cannot be completed yet)`}
                      {progress.notDone > 0 && `, ${progress.notDone} not done`}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {checklistResultsFirst(inspection.checkItems).map(
                        (item: InspectionCheckItem, index: number) => (
                          <div
                            key={item.id || index}
                            className="flex items-start gap-3 rounded-lg border p-3"
                          >
                            {getCheckItemIcon(item.status)}
                            <div className="flex-1">
                              <div className="font-medium text-zinc-900 dark:text-zinc-100">
                                {item.checkPoint}
                              </div>
                              {item.remarks && (
                                <div className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                                  {item.remarks}
                                </div>
                              )}
                              {item.photosRequired && (
                                <Badge
                                  variant={
                                    isMissingRequiredPhoto(item)
                                      ? 'destructive'
                                      : 'secondary'
                                  }
                                  className="mt-2"
                                >
                                  <Camera className="size-3" />
                                  {isMissingRequiredPhoto(item)
                                    ? 'Photo required, none added'
                                    : 'Photo required'}
                                </Badge>
                              )}
                              {(item.photoUrls ?? []).some(Boolean) && (
                                <div className="mt-2 flex flex-wrap gap-2">
                                  {(item.photoUrls ?? []).map(
                                    (url, photoIndex) =>
                                      url ? (
                                        <a
                                          key={url}
                                          href={url}
                                          target="_blank"
                                          rel="noreferrer"
                                          className="size-16 overflow-hidden rounded-lg border"
                                        >
                                          {/* eslint-disable-next-line @next/next/no-img-element */}
                                          <img
                                            src={url}
                                            alt={`Photo ${photoIndex + 1} of ${item.checkPoint}`}
                                            className="size-full object-cover"
                                          />
                                        </a>
                                      ) : null
                                  )}
                                </div>
                              )}
                            </div>
                            <Badge variant="outline">
                              {checkItemStatusLabels[item.status]}
                            </Badge>
                          </div>
                        )
                      )}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>

            {categoryRows.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ListChecks className="h-5 w-5 text-zinc-500" />
                    Compliance by category
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {categoryRows.map((row) => (
                    <div key={row.category}>
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <span className="truncate text-zinc-700 dark:text-zinc-300">
                          {row.category}
                        </span>
                        <span className="shrink-0 text-zinc-600 tabular-nums dark:text-zinc-400">
                          {row.scored > 0
                            ? `${Math.round((row.passed / row.scored) * 100)}% (${row.passed}/${row.scored})`
                            : 'Not scored yet'}
                        </span>
                      </div>
                      <div className="mt-1 h-2 rounded-full bg-zinc-200 dark:bg-zinc-700">
                        <div
                          className={
                            row.failed > 0
                              ? 'h-2 rounded-full bg-amber-500'
                              : 'h-2 rounded-full bg-green-600'
                          }
                          style={{
                            width: `${row.scored > 0 ? (row.passed / row.scored) * 100 : 0}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>

        <TabsContent value="history">
          <Card>
            <CardHeader>
              <CardTitle>History</CardTitle>
              <CardDescription>
                Every change to this inspection, its check points, defects, NCRs
                and reinspections, oldest first.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <InspectionEventTimeline
                source={{ kind: 'inspection', id: inspection.id }}
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default function InspectionDetailsPage() {
  return (
    <AccessGate
      config={INSPECTION_READ_ACCESS}
      subject="view inspections"
      allowed="roles your organization has given this permission"
      backHref={routes.href}
      backLabel="Back to Home"
    >
      <InspectionDetailsPageContent />
    </AccessGate>
  );
}
