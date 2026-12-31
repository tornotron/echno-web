/**
 * What each dashboard's Needs Attention card lists, from rows the page already
 * reads. Each selector puts what is late first, then what is waiting on
 * someone, and caps the list; `total` counts every match.
 */
import {
  AlertCircle,
  CalendarX,
  Clock,
  FileWarning,
  ShieldAlert,
  UserX,
} from 'lucide-react';
import { format } from 'date-fns';
import {
  Employee,
  EmployeeStatus,
  getEmployeeStatusLabel,
} from '@tornotron/echno-core/employee/types';
import { NcrStatus, type Ncr } from '@/types/inspection';
import type { AttentionItem } from './attention-item';
import {
  ConstructionInvoiceStatus,
  type ConstructionInvoice,
} from '@/types/finance/invoice';
import { formatRupees } from '@/lib/utils/currency';
import { routes } from '@/nav';

export const ATTENTION_LIMIT = 5;

export interface AttentionSelection {
  items: AttentionItem[];
  total: number;
}

function capped(all: AttentionItem[], limit: number): AttentionSelection {
  return { items: all.slice(0, limit), total: all.length };
}

/** Start of the reader's day, so a record due today is not yet late. */
function startOfDay(now: Date): number {
  const day = new Date(now);
  day.setHours(0, 0, 0, 0);
  return day.getTime();
}

const time = (value: string | undefined) =>
  value ? new Date(value).getTime() : Number.POSITIVE_INFINITY;

// ── Inspections ─────────────────────────────────────────────────────────────

/** The fields of an inspection row this card reads. */
export interface ScheduledInspectionRow {
  id: string;
  inspectionNumber: string;
  title: string;
  scheduledDate?: string;
}

/**
 * Scheduled inspections whose date has passed, oldest first, then open NCRs,
 * by target date. `openNcrTotal` is the server's count when the NCRs passed
 * are one page of the register.
 */
export function selectInspectionAttention(
  scheduled: ScheduledInspectionRow[],
  openNcrs: Pick<Ncr, 'id' | 'ncrNumber' | 'title' | 'status' | 'targetDate'>[],
  now: Date,
  { openNcrTotal, limit = ATTENTION_LIMIT } = {} as {
    openNcrTotal?: number;
    limit?: number;
  }
): AttentionSelection {
  const today = startOfDay(now);

  const overdue: AttentionItem[] = scheduled
    .filter((row) => time(row.scheduledDate) < today)
    .toSorted((a, b) => time(a.scheduledDate) - time(b.scheduledDate))
    .map((row) => ({
      key: `inspection-${row.id}`,
      title: `${row.inspectionNumber} · ${row.title}`,
      detail: `Was due ${format(new Date(row.scheduledDate!), 'MMM dd')}`,
      href: routes.inspections.detail(row.id).href,
      icon: CalendarX,
      tone: 'red',
    }));

  const open = openNcrs.filter((ncr) => ncr.status === NcrStatus.OPEN);
  const ncrs: AttentionItem[] = open
    .toSorted((a, b) => time(a.targetDate) - time(b.targetDate))
    .map((ncr) => ({
      key: `ncr-${ncr.id}`,
      title: `${ncr.ncrNumber} · ${ncr.title}`,
      detail: ncr.targetDate
        ? `Open NCR, target ${format(new Date(ncr.targetDate), 'MMM dd')}`
        : 'Open NCR',
      href: routes.inspections.ncr.detail(ncr.id).href,
      icon: ShieldAlert,
      tone: 'amber',
    }));

  const all = [...overdue, ...ncrs];
  const unseenNcrs = Math.max(0, (openNcrTotal ?? open.length) - open.length);
  return {
    items: all.slice(0, limit),
    total: all.length + unseenNcrs,
  };
}

// ── Finance ─────────────────────────────────────────────────────────────────

const SETTLED = new Set([
  ConstructionInvoiceStatus.PAID,
  ConstructionInvoiceStatus.CANCELLED,
  ConstructionInvoiceStatus.DRAFT,
]);

/** Whether an invoice still owes money past its due date. */
export function isInvoiceOverdue(
  invoice: Pick<ConstructionInvoice, 'status' | 'dueDate' | 'balanceAmount'>,
  now: Date
): boolean {
  if (invoice.status === ConstructionInvoiceStatus.OVERDUE) return true;
  if (SETTLED.has(invoice.status)) return false;
  return invoice.balanceAmount > 0 && time(invoice.dueDate) < startOfDay(now);
}

/** Overdue invoices, longest overdue first, then those awaiting approval. */
export function selectFinanceAttention(
  invoices: ConstructionInvoice[],
  now: Date,
  limit = ATTENTION_LIMIT
): AttentionSelection {
  const overdue: AttentionItem[] = invoices
    .filter((invoice) => isInvoiceOverdue(invoice, now))
    .toSorted((a, b) => time(a.dueDate) - time(b.dueDate))
    .map((invoice) => ({
      key: `overdue-${invoice.id}`,
      title: invoice.invoiceNumber,
      detail: invoice.dueDate
        ? `${formatRupees(invoice.balanceAmount)} due ${format(new Date(invoice.dueDate), 'MMM dd')}`
        : `${formatRupees(invoice.balanceAmount)} overdue`,
      href: routes.finance.invoices.detail(invoice.id).href,
      icon: FileWarning,
      tone: 'red',
    }));

  const pending: AttentionItem[] = invoices
    .filter((invoice) => invoice.status === ConstructionInvoiceStatus.PENDING)
    .toSorted((a, b) => time(a.issueDate) - time(b.issueDate))
    .map((invoice) => ({
      key: `pending-${invoice.id}`,
      title: invoice.invoiceNumber,
      detail: `${formatRupees(invoice.totalAmount)} awaiting approval`,
      href: routes.finance.invoices.detail(invoice.id).href,
      icon: Clock,
      tone: 'amber',
    }));

  return capped([...overdue, ...pending], limit);
}

// ── Workforce ───────────────────────────────────────────────────────────────

const WATCHED: EmployeeStatus[] = [
  EmployeeStatus.suspended,
  EmployeeStatus.probation,
  EmployeeStatus.onLeave,
];

/** Suspended employees first, then those on probation, then those on leave. */
export function selectWorkforceAttention(
  employees: Pick<Employee, 'id' | 'name' | 'status' | 'designation'>[],
  limit = ATTENTION_LIMIT
): AttentionSelection {
  const all: AttentionItem[] = employees
    .filter((employee) => WATCHED.includes(employee.status))
    .toSorted(
      (a, b) =>
        WATCHED.indexOf(a.status) - WATCHED.indexOf(b.status) ||
        a.name.localeCompare(b.name)
    )
    .map((employee) => ({
      key: `employee-${employee.id}`,
      title: employee.name,
      detail: [getEmployeeStatusLabel(employee.status), employee.designation]
        .filter(Boolean)
        .join(' · '),
      href: routes.workforce.employees.employeeManagement.detail(employee.id)
        .href,
      icon: employee.status === EmployeeStatus.suspended ? UserX : AlertCircle,
      tone: employee.status === EmployeeStatus.suspended ? 'red' : 'amber',
    }));

  return capped(all, limit);
}
