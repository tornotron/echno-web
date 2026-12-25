/**
 * lib/utils/breadcrumb-utils.ts
 *
 * Utility functions used by the breadcrumbs component to resolve
 * human-readable names for dynamic ID segments in the URL.
 */

import { LeaveRequest } from '@tornotron/echno-core/leave/types';
import { Material } from '@tornotron/echno-core/materials/types';
import { Indent } from '@tornotron/echno-core/indents/types';
import { PurchaseOrder } from '@tornotron/echno-core/purchase-orders/types';
import { SiteTransfer } from '@tornotron/echno-core/site-transfers/types';
import { leaveFromMap } from '@/lib/utils/leave-path-map';
import { Employee } from '@tornotron/echno-core/employee/types';
import { Issue } from '@tornotron/echno-core/issue/types';
import { Labour } from '@tornotron/echno-core/labour/types';
import { OrganizationSummary } from '@tornotron/echno-core/organization/types';
import { Project } from '@tornotron/echno-core/project/types';
import { StorageLocation } from '@tornotron/echno-core/storage-locations/types';
import { Task } from '@tornotron/echno-core/task/types';
import { Vendor } from '@tornotron/echno-core/vendor/types';

/**
 * Optional callback used by `getNameForId` to resolve names for segments
 * that are not yet backed by real API data (e.g. mock/placeholder modules).
 * Receives the parent segment and the numeric ID, and should return a
 * human-readable name or `undefined` to fall back to the raw ID.
 */
export type FallbackNameResolver = (
  parentSegment: string,
  numericId: number
) => string | undefined;

/** Data structure for breadcrumb items used in the UI.
 *
 * @param href              – The URL the breadcrumb points to.
 * @param label             – The display label for the breadcrumb.
 * @param fullName          – The full, non-truncated name (used for tooltips).
 * @param isLast            – Whether this is the last breadcrumb (current page).
 * @param isNonInteractive  – Whether this breadcrumb should be rendered as plain text (not a link).
 * @param isTruncated       – Whether the label has been truncated and should show a tooltip.
 */

export interface BreadcrumbItemData {
  href: string;
  label: string;
  fullName: string;
  isLast: boolean;
  isNonInteractive: boolean;
  isTruncated: boolean;
}

/**
 * Resolve a human-readable name for a numeric/UUID segment in the URL.
 *
 * @param id       – The raw ID segment from the URL.
 * @param context  – All path segments *before* the ID (used to determine the parent resource).
 * @param employee      – The employee named by the path, when the path names one.
 * @param leaveRequests – Optional list of leave requests for lookup.
 * @param organizations – Optional list of organizations for lookup.
 * @param project       – The project named by the path, when the path names one.
 * @param task              – Optional single task for lookup.
 * @param issue             – Optional single issue for lookup.
 * @param chatRoomName
 * @param fallbackResolver  – Optional callback for segments with no resolver above.
 * @param vendor
 * @param material
 * @param indent
 * @param storageLocation
 * @param purchaseOrder
 * @param labour
 * @param siteTransfer
 */
export function getNameForId(
  id: string,
  context: string[],
  employee?: Employee,
  leaveRequests?: LeaveRequest[],
  organizations?: OrganizationSummary[],
  project?: Project,
  task?: Task,
  issue?: Issue,
  chatRoomName?: string,
  fallbackResolver?: FallbackNameResolver,
  vendor?: Vendor,
  material?: Material,
  indent?: Indent,
  storageLocation?: StorageLocation,
  purchaseOrder?: PurchaseOrder,
  labour?: Labour,
  siteTransfer?: SiteTransfer
): string {
  const numericId = Number.parseInt(id, 10);
  const parentSegment = context.at(-1);

  if (parentSegment === 'chat') {
    return chatRoomName ?? `Room ${id}`;
  }

  if (parentSegment === 'vendors') {
    return vendor?.name ?? `Vendor ${id}`;
  }

  if (parentSegment === 'materials') {
    return material?.materialName ?? `Material ${id}`;
  }

  if (parentSegment === 'indents') {
    return indent?.indentNumber ?? `Indent ${id}`;
  }

  if (parentSegment === 'storage-locations') {
    return storageLocation?.locationName ?? `Location ${id}`;
  }

  if (parentSegment === 'purchase-orders') {
    return purchaseOrder?.poNumber ?? `PO ${id}`;
  }

  if (parentSegment === 'labour') {
    return labour?.fullName ?? `Labour ${id}`;
  }

  if (parentSegment === 'transfers') {
    return siteTransfer?.transferNumber ?? `Transfer ${id}`;
  }

  if (parentSegment === 'projects' || parentSegment === 'all-projects') {
    return (
      (project?.id === numericId ? project.projectName : undefined) ??
      `Project ${id}`
    );
  }
  if (parentSegment === 'tasks') {
    return task?.title ?? `Task ${id}`;
  }
  if (parentSegment === 'issues') {
    return issue?.title ?? `Issue ${id}`;
  }
  if (
    parentSegment === 'employees' ||
    parentSegment === 'employee-management' ||
    parentSegment === 'attendance'
  ) {
    // The path names one employee, so the breadcrumb resolves that one rather
    // than searching a copy of the whole directory.
    return (
      (employee?.id !== undefined && employee.id === numericId
        ? employee.name
        : undefined) ?? 'Employee'
    );
  }
  if (parentSegment === 'requests' && context.includes('leaves')) {
    // Use real leave request data if available
    return (
      leaveRequests?.find((r) => r.id === numericId)?.requestNumber ??
      `Request #${id}`
    );
  }
  if (parentSegment === 'organizations') {
    // Use real organization data if available
    return (
      organizations?.find((o) => o.id === numericId)?.organizationName ??
      `Organization ${id}`
    );
  }
  // Delegate to the fallback resolver for segments with no resolver above
  if (parentSegment && fallbackResolver) {
    const resolved = fallbackResolver(parentSegment, numericId);
    if (resolved !== undefined) return resolved;
  }

  return id;
}

// ---------------------------------------------------------------------------
// recordFallbackResolver
// ---------------------------------------------------------------------------

/**
 * Names the id segment of the record pages that have no resolver of their own.
 * An asset has its name once loaded. The others read as what they are, with no
 * lookup behind them, so a crumb can never show some other record's name.
 */
export function recordFallbackResolver(asset?: {
  id: number;
  name: string;
}): FallbackNameResolver {
  return (parentSegment, numericId) => {
    switch (parentSegment) {
      case 'assets': {
        return asset?.id === numericId ? asset.name : 'Asset';
      }
      case 'stock-adjustments': {
        return 'Stock Adjustment';
      }
      case 'goods-receipts': {
        return 'Goods Receipt';
      }
      case 'receipts': {
        return 'Receipt';
      }
      case 'expenses': {
        return 'Expense';
      }
      default: {
        return;
      }
    }
  };
}

// ---------------------------------------------------------------------------
// truncateText — also used by overrides that insert new breadcrumb segments
// ---------------------------------------------------------------------------

export function truncateText(text: string, maxLength: number = 30): string {
  return text.length <= maxLength ? text : text.slice(0, maxLength) + '...';
}

// ---------------------------------------------------------------------------
// Breadcrumb override helpers
// ---------------------------------------------------------------------------

/** Recalculate `isLast` on every item after a splice / removal.
 * Call this after mutating the breadcrumb items array to ensure the last item is correctly marked.
 *
 * @param items – The breadcrumb items array to update in place.
 */
function recalcIsLast(items: BreadcrumbItemData[]): void {
  for (const [i, item] of items.entries()) {
    item.isLast = i === items.length - 1;
  }
}

/**
 * Apply all contextual breadcrumb overrides **in place**.
 *
 * Call this after the initial breadcrumb items have been built from the URL
 * segments. It inspects `pathname` and `searchParams` to decide which
 * overrides to apply.
 *
 * @param items        – The mutable array of breadcrumb items.
 * @param pathname     – The current URL pathname.
 * @param searchParams – The current URL search params.
 * @param task         – Optional task data (needed by issue-from-task overrides).
 */
export function applyBreadcrumbOverrides(
  items: BreadcrumbItemData[],
  pathname: string,
  searchParams: URLSearchParams,
  task?: Task
): void {
  const fromParam = searchParams.get('from');
  const taskIdParam = searchParams.get('taskId');
  const editParam = searchParams.get('edit');

  // 1. Leave request detail — override "Requests" / "My Leave Requests" based
  //    on `from`
  const isLeaveRequestDetail = /\/workforce\/leaves\/requests\/\d+$/.test(
    pathname
  );
  if (isLeaveRequestDetail && fromParam && leaveFromMap[fromParam]) {
    const override = leaveFromMap[fromParam];
    const requestsIndex = items.findIndex(
      (item) => item.label === 'Requests' || item.label === 'My Leave Requests'
    );
    if (requestsIndex !== -1) {
      if (override.label === 'Leave Management') {
        // From a dashboard — remove the "My Leave Requests" breadcrumb since
        // "Leave Management" is already shown from the `leaves` segment
        items.splice(requestsIndex, 1);
        recalcIsLast(items);
      } else {
        // From a different list page — override the label and href
        items[requestsIndex] = {
          ...items[requestsIndex],
          label: override.label,
          fullName: override.label,
          href: override.href,
          isTruncated: false,
        };
      }
    }
  }

  // 2. Issue detail from task — replace "Issues" with Tasks ▸ [Task Title]
  const isIssueDetailPage = /\/issues\/\d+/.test(pathname);
  if (isIssueDetailPage && fromParam === 'task' && taskIdParam && task) {
    const issuesIndex = items.findIndex((item) => item.label === 'Issues');
    if (issuesIndex !== -1) {
      const projectHref = items[issuesIndex].href.replace('/issues', '');

      const taskTitleFull = task.title;
      const taskTitleLabel = truncateText(taskTitleFull);

      items.splice(
        issuesIndex,
        1,
        {
          href: `${projectHref}/tasks`,
          label: 'Tasks',
          fullName: 'Tasks',
          isLast: false,
          isNonInteractive: false,
          isTruncated: false,
        },
        {
          href: `${projectHref}/tasks/${taskIdParam}`,
          label: taskTitleLabel,
          fullName: taskTitleFull,
          isLast: false,
          isNonInteractive: false,
          isTruncated: taskTitleLabel !== taskTitleFull,
        }
      );

      recalcIsLast(items);
    }
  }

  // 3. New issue from task — same replacement but keeps the trailing "New"
  const isNewIssuePage = pathname.endsWith('/issues/new');
  if (isNewIssuePage && taskIdParam && task) {
    const issuesIndex = items.findIndex((item) => item.label === 'Issues');
    if (issuesIndex !== -1) {
      const projectHref = items[issuesIndex].href.replace('/issues', '');

      const taskTitleFull = task.title;
      const taskTitleLabel = truncateText(taskTitleFull);

      items.splice(
        issuesIndex,
        1,
        {
          href: `${projectHref}/tasks`,
          label: 'Tasks',
          fullName: 'Tasks',
          isLast: false,
          isNonInteractive: false,
          isTruncated: false,
        },
        {
          href: `${projectHref}/tasks/${taskIdParam}`,
          label: taskTitleLabel,
          fullName: taskTitleFull,
          isLast: false,
          isNonInteractive: false,
          isTruncated: taskTitleLabel !== taskTitleFull,
        }
      );

      recalcIsLast(items);
    }
  }

  // 4. Leave apply in edit mode — relabel "Apply for Leave" → "Edit Leave Request"
  //
  // The suffix matched here has to be the live route. It named
  // `/workforce/leaves/apply`, a path this app has never served, so the
  // relabel never fired and an edit read as a fresh application.
  const isLeaveApplyPage = pathname.endsWith('/attendance/my-leaves/apply');
  if (isLeaveApplyPage && editParam) {
    const applyIndex = items.findIndex(
      (item) => item.label === 'Apply for Leave'
    );
    if (applyIndex !== -1) {
      items[applyIndex] = {
        ...items[applyIndex],
        label: 'Edit Leave Request',
        fullName: 'Edit Leave Request',
        isTruncated: false,
      };
    }
  }
}

// ---------------------------------------------------------------------------
// Inspection-module records
// ---------------------------------------------------------------------------

/** The inspection-module records a path names, each by its raw id. */
export interface InspectionRecordIds {
  inspectionId?: string;
  ncrId?: string;
  checklistTemplateId?: string;
  billId?: string;
  contractId?: string;
}

const INSPECTION_SUBROUTES = new Set([
  'new',
  'qa-qc',
  'safety',
  'ncr',
  'observations',
  'checklists',
  'reports',
  'billing',
]);

/**
 * Reads the ids of the inspection, NCR, checklist, bill and contract records a
 * path names, so the breadcrumbs can show their names in place of the id.
 *
 * @param pathname - The current URL pathname.
 * @returns The ids found; a record the path does not name is left undefined.
 */
export function parseInspectionRecordIds(
  pathname: string
): InspectionRecordIds {
  const pick = (re: RegExp) => pathname.match(re)?.[1];
  const inspection = pick(/\/inspections\/([^/]+)(?:\/|$)/);
  return {
    inspectionId:
      inspection && !INSPECTION_SUBROUTES.has(inspection)
        ? inspection
        : undefined,
    ncrId: pick(/\/inspections\/ncr\/([^/]+)/),
    checklistTemplateId: pick(/\/inspections\/checklists\/([^/]+)/),
    billId: pick(/\/billing\/bills\/([^/]+)/),
    contractId: pick(/\/billing\/contracts\/(\d+)/),
  };
}

/** The inspection categories that have a list page, keyed by URL segment. */
const INSPECTION_CATEGORY_LISTS: Record<string, string> = {
  'qa-qc': 'QA/QC',
  safety: 'Safety',
};

/**
 * The list page an open inspection belongs to, for the sidebar to highlight.
 *
 * @param category - The open inspection's category, once loaded.
 * @returns The QA/QC or Safety list path, or undefined for other categories.
 */
export function inspectionListPath(
  category: string | undefined
): string | undefined {
  return category && INSPECTION_CATEGORY_LISTS[category]
    ? `/users/dashboard/inspections/${category}`
    : undefined;
}

/**
 * Inserts the QA/QC or Safety list between "Inspections" and an open
 * inspection, so the trail reads the way the user came in.
 *
 * The URL of an inspection carries no category, so the step comes from the
 * loaded record. Categories without a list of their own add nothing.
 *
 * @param items - The mutable breadcrumb items.
 * @param pathname - The current URL pathname.
 * @param category - The open inspection's category, once loaded.
 */
export function applyInspectionCategoryCrumb(
  items: BreadcrumbItemData[],
  pathname: string,
  category: string | undefined
): void {
  const label = category ? INSPECTION_CATEGORY_LISTS[category] : undefined;
  if (!label || !parseInspectionRecordIds(pathname).inspectionId) return;
  const index = items.findIndex((item) => /\/inspections$/.test(item.href));
  if (index === -1) return;
  const href = `${items[index].href}/${category}`;
  if (items[index + 1]?.href === href) return;
  items.splice(index + 1, 0, {
    href,
    label,
    fullName: label,
    isLast: false,
    isNonInteractive: false,
    isTruncated: false,
  });
  recalcIsLast(items);
}
