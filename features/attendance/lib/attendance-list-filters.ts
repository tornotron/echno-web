/**
 * The filter bar on the project attendance list, turned into request params.
 *
 * Lifted out of the page so the two geofence filters can be tested without
 * rendering it. echno-backend#712 added both to
 * `GET /attendance/web/project/{projectId}` and echno-core#99 taught the client
 * to send them; the page had been assembling its params inline, which is how
 * the parameters were missed on this endpoint in the first place.
 */

import type {
  AttendanceListParams,
  AttendanceStatus,
} from '@tornotron/echno-core/attendance/types';

/**
 * Whether the list is narrowed to the days held for a geofence decision.
 *
 * `withinBoundary` is a question in its own right rather than the absence of
 * one: it asks for the ordinary days, which is not the same answer as `all`.
 */
export type GeofenceHoldFilter = 'all' | 'held' | 'withinBoundary';

/** Where in the approval workflow the listed days should sit. */
export type ApprovalDecisionFilter =
  | 'all'
  | 'pending'
  | 'approved'
  | 'rejected';

/** The filter-bar state this page holds, as the controls hold it. */
export interface AttendanceFilterState {
  /** Selected project id as a string, or `'all'`. */
  projectFilter: string;
  /** The day being listed, `YYYY-MM-DD`. */
  date: string;
  /** Selected {@link AttendanceStatus} value, or `'all'`. */
  statusFilter: string;
  /** Whether to narrow to the days held for a geofence decision. */
  geofenceHoldFilter: GeofenceHoldFilter;
  /** Whether to narrow to a point in the approval workflow. */
  decisionFilter: ApprovalDecisionFilter;
  /** Free-text search box contents. */
  search: string;
  /** Page number as the pager holds it, 1-based. */
  page: number;
  /** Rows per page. */
  pageSize: number;
}

/**
 * Builds the list request from the filter bar, or `null` when there is nothing
 * to ask for.
 *
 * The endpoint is scoped to one project, so with no project chosen there is no
 * request to make and the caller defers the query rather than sending a
 * meaningless one.
 *
 * The two geofence filters stay separate on purpose. `held` is the selective
 * one: a check-in creates every record `PENDING` and nothing moves it until
 * somebody decides, so a pending decision describes nearly every row while a
 * held day describes the few that were marked away from the site boundary.
 * Keeping them independent is what lets an approver ask for the days that were
 * held and have since been approved, which one four-valued control could not
 * express.
 *
 * @param filters - The filter-bar state.
 * @returns Params for `useAttendanceByProject`, or `null` to defer the query.
 */
export function attendanceListParamsFrom(
  filters: AttendanceFilterState
): AttendanceListParams | null {
  if (filters.projectFilter === 'all') return null;

  return {
    projectId: Number(filters.projectFilter),
    date: filters.date,
    status:
      filters.statusFilter === 'all'
        ? undefined
        : (filters.statusFilter as AttendanceStatus),
    // Undefined only for `all`. `withinBoundary` sends `false`, which is the
    // question "just the ordinary days"; dropping it would answer with every
    // day while the control still read as set.
    requiresApproval:
      filters.geofenceHoldFilter === 'all'
        ? undefined
        : filters.geofenceHoldFilter === 'held',
    approvalStatus:
      filters.decisionFilter === 'all' ? undefined : filters.decisionFilter,
    search: filters.search || undefined,
    page: filters.page - 1, // backend is 0-based
    size: filters.pageSize,
  };
}

const GEOFENCE_VALUES: ReadonlySet<string> = new Set<GeofenceHoldFilter>([
  'all',
  'held',
  'withinBoundary',
]);
const DECISION_VALUES: ReadonlySet<string> = new Set<ApprovalDecisionFilter>([
  'all',
  'pending',
  'approved',
  'rejected',
]);
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

/** True for a `YYYY-MM-DD` string naming a real calendar day. */
function isCalendarDay(raw: string): boolean {
  if (!ISO_DAY.test(raw)) return false;
  const [y, m, d] = raw.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return (
    y > 0 &&
    date.getUTCFullYear() === y &&
    date.getUTCMonth() === m - 1 &&
    date.getUTCDate() === d
  );
}

function positiveInt(raw: string | null, fallback: number): number {
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : fallback;
}

/**
 * Reads the filter bar back out of the page URL.
 *
 * The list keeps its filters in the query string so that opening a record and
 * pressing Back returns to the same day, project, search and page. Anything
 * missing or malformed falls back to the default the controls start with.
 *
 * @param params - The page's current search params.
 * @param today - The day to list when the URL names none, `YYYY-MM-DD`.
 * @returns The filter-bar state the URL describes.
 */
export function attendanceFiltersFromSearchParams(
  params: Pick<URLSearchParams, 'get'>,
  today: string
): AttendanceFilterState {
  const date = params.get('date');
  const geofence = params.get('geofence') as GeofenceHoldFilter | null;
  const decision = params.get('decision') as ApprovalDecisionFilter | null;
  return {
    projectFilter: params.get('project') || 'all',
    date: date && isCalendarDay(date) ? date : today,
    statusFilter: params.get('status') || 'all',
    geofenceHoldFilter:
      geofence && GEOFENCE_VALUES.has(geofence) ? geofence : 'all',
    decisionFilter:
      decision && DECISION_VALUES.has(decision) ? decision : 'all',
    search: params.get('q') ?? '',
    page: positiveInt(params.get('page'), 1),
    pageSize: positiveInt(params.get('size'), 10),
  };
}

/**
 * Writes the filter bar into a query string, leaving defaults out. The day
 * is always written: left out for "today", a list opened yesterday and
 * returned to with Back would show the next day instead.
 *
 * @param filters - The filter-bar state.
 * @returns The query string without a leading `?`.
 */
export function attendanceFiltersToSearchParams(
  filters: AttendanceFilterState
): string {
  const out = new URLSearchParams();
  if (filters.projectFilter !== 'all')
    out.set('project', filters.projectFilter);
  out.set('date', filters.date);
  if (filters.statusFilter !== 'all') out.set('status', filters.statusFilter);
  if (filters.geofenceHoldFilter !== 'all')
    out.set('geofence', filters.geofenceHoldFilter);
  if (filters.decisionFilter !== 'all')
    out.set('decision', filters.decisionFilter);
  if (filters.search) out.set('q', filters.search);
  if (filters.page !== 1) out.set('page', String(filters.page));
  if (filters.pageSize !== 10) out.set('size', String(filters.pageSize));
  return out.toString();
}
