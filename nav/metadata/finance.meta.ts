import {
  Wallet,
  ReceiptText,
  Receipt,
  CreditCard,
  FileSpreadsheet,
  TrendingDown,
  PiggyBank,
  FolderTree,
  Tags,
  Settings,
  BookOpen,
  Banknote,
  Undo2,
  HandCoins,
  FileCheck,
} from 'lucide-react';
import type { MetadataRegistry, RouteMetadata } from '../types';
import {
  CONSTRUCTION_INVOICES_ACCESS,
  FINANCE_CREATE_ACCESS,
  FINANCE_EDIT_ACCESS,
  FINANCE_LEDGER_ACCESS,
  FINANCE_REPORTS_ACCESS,
  PAYABLES_ACCESS,
  EXPENSE_CREATE_ACCESS,
  EXPENSE_EDIT_ACCESS,
  PAYMENT_REVERSALS_READ_ACCESS,
} from '../access/roles';

/**
 * Construction invoices are read under `finance:read`, raised under
 * `finance:create` and changed under `finance:edit`, so the whole surface is
 * gated and hidden from anyone else rather than offered and then refused.
 */
const invoices = {
  access: CONSTRUCTION_INVOICES_ACCESS,
  hideWhenLocked: true,
} satisfies RouteMetadata;

export const financeMetadata = {
  finance: {
    label: 'Finance',
    icon: Wallet,
    section: 'operations',
    order: 7,
  },

  // ── receipts ──────────────────────────────────────────────────────────────
  'finance-receipts': {
    label: 'Receipts',
    icon: Receipt,
    description: 'Record and track money received against invoices.',
    order: 1,
  },
  'finance-receipts-new': {
    access: EXPENSE_CREATE_ACCESS,
    hideWhenLocked: true,
    label: 'New Receipt',
    sidebarHidden: true,
  },
  'finance-receipts-[id]': { label: 'Receipt', sidebarHidden: true },
  'finance-receipts-[id]-edit': {
    access: EXPENSE_EDIT_ACCESS,
    hideWhenLocked: true,
    label: 'Edit',
    sidebarHidden: true,
  },

  // ── payments ──────────────────────────────────────────────────────────────
  'finance-payments': {
    label: 'Payments',
    icon: CreditCard,
    description: 'Record payments made to vendors and settle invoices.',
    order: 2,
    access: FINANCE_LEDGER_ACCESS,
  },
  'finance-payments-new': {
    access: FINANCE_CREATE_ACCESS,
    hideWhenLocked: true,
    label: 'New Payment',
    sidebarHidden: true,
  },
  'finance-payments-[id]': {
    access: FINANCE_LEDGER_ACCESS,
    hideWhenLocked: true,
    label: 'Payment',
    sidebarHidden: true,
  },
  'finance-payments-[id]-edit': {
    access: FINANCE_EDIT_ACCESS,
    hideWhenLocked: true,
    label: 'Edit',
    sidebarHidden: true,
  },

  // ── customer payments (receipts against customer invoices) ─────────────────
  'finance-customer-payments': {
    label: 'Customer Payments',
    icon: HandCoins,
    description:
      'Payments received from customers and the invoices each one settled.',
    order: 4.5,
    access: FINANCE_LEDGER_ACCESS,
  },
  'finance-customer-payments-[id]': {
    access: FINANCE_LEDGER_ACCESS,
    hideWhenLocked: true,
    label: 'Customer Payment',
    sidebarHidden: true,
  },

  // ── payment reversals ─────────────────────────────────────────────────────
  'finance-payment-reversals': {
    label: 'Payment Reversals',
    icon: Undo2,
    description:
      'Ask for a posted payment to be reversed, and approve or reject the requests.',
    order: 12,
    access: PAYMENT_REVERSALS_READ_ACCESS,
    hideWhenLocked: true,
  },

  // ── invoices ──────────────────────────────────────────────────────────────
  'finance-invoices': {
    ...invoices,
    label: 'Invoices',
    icon: FileSpreadsheet,
    description: 'Raise and track vendor invoices and outstanding balances.',
    order: 3,
  },
  'finance-invoices-new': {
    access: FINANCE_CREATE_ACCESS,
    hideWhenLocked: true,
    label: 'New Invoice',
    sidebarHidden: true,
  },
  'finance-invoices-[id]': {
    ...invoices,
    label: 'Invoice',
    sidebarHidden: true,
  },
  'finance-invoices-[id]-edit': {
    access: FINANCE_EDIT_ACCESS,
    hideWhenLocked: true,
    label: 'Edit',
    sidebarHidden: true,
  },

  // ── customer invoices (accounts receivable) ────────────────────────────────
  'finance-customer-invoices': {
    label: 'Customer Invoices',
    icon: ReceiptText,
    description:
      'Issue and cancel the receivables raised to a customer, and see what is still owed.',
    order: 4,
    access: FINANCE_LEDGER_ACCESS,
  },

  // ── payables (accounts payable) ───────────────────────────────────────────
  'finance-payables': {
    label: 'Payables',
    icon: Banknote,
    description:
      'Track what is owed to contractors and vendors, and record payments against it.',
    order: 5,
    access: PAYABLES_ACCESS,
  },

  // ── expenses ──────────────────────────────────────────────────────────────
  'finance-expenses': {
    label: 'Expenses',
    icon: TrendingDown,
    description: 'Log day-to-day site and operational expenses.',
    order: 6,
  },
  'finance-expenses-new': {
    access: EXPENSE_CREATE_ACCESS,
    hideWhenLocked: true,
    label: 'New Expense',
    sidebarHidden: true,
  },
  'finance-expenses-[id]': { label: 'Expense', sidebarHidden: true },
  'finance-expenses-[id]-edit': {
    access: EXPENSE_EDIT_ACCESS,
    hideWhenLocked: true,
    label: 'Edit',
    sidebarHidden: true,
  },

  // ── budgets ───────────────────────────────────────────────────────────────
  'finance-budgets': {
    label: 'Budgets',
    icon: PiggyBank,
    description:
      'Per-project budget allocation and spend across the organization.',
    order: 7,
    access: FINANCE_LEDGER_ACCESS,
  },

  // ── chart of accounts ───────────────────────────────────────────────────────
  'finance-chart-of-accounts': {
    label: 'Chart of Accounts',
    icon: FolderTree,
    description:
      'Maintain ledger accounts and import or export the chart as CSV.',
    order: 8,
    access: FINANCE_LEDGER_ACCESS,
  },

  // ── journal entries ─────────────────────────────────────────────────────────
  'finance-journal-entries': {
    label: 'Journal Entries',
    icon: BookOpen,
    description:
      'Review ledger postings and reverse an entry that was posted in error.',
    order: 9,
    access: FINANCE_LEDGER_ACCESS,
  },

  // ── cost categories ─────────────────────────────────────────────────────────
  'finance-cost-categories': {
    label: 'Cost Categories',
    icon: Tags,
    description: 'Define the budget heads used to allocate and tag costs.',
    order: 10,
    access: FINANCE_LEDGER_ACCESS,
  },

  // ── reports: GST documents issued ───────────────────────────────────────────
  'finance-gst-documents-issued': {
    label: 'GST Documents Issued',
    icon: FileCheck,
    description:
      'Invoice numbers issued in a period with the cancelled count, for GSTR-1 Table 13.',
    order: 10.5,
    access: FINANCE_REPORTS_ACCESS,
    hideWhenLocked: true,
  },

  // ── finance settings ────────────────────────────────────────────────────────
  'finance-settings': {
    label: 'Finance Settings',
    icon: Settings,
    description:
      'Configure ledger posting accounts and the invoice approval threshold.',
    order: 11,
    access: FINANCE_LEDGER_ACCESS,
  },
} satisfies MetadataRegistry;
