/**
 * nav/generated/route-helpers.generated.ts
 *
 * AUTO-GENERATED — do not edit by hand.
 * Run `bun routes:generate` to regenerate from the filesystem.
 *
 * Source: app/users/dashboard (scanned recursively)
 * Generated: 2026-12-30
 */

const BASE = '/users/dashboard';
const b = (path: string) => `${BASE}${path}`;

export const routes = {
  href: b(''),

  attendance: {
    href: b('/attendance'),
    approvals: b('/attendance/approvals'),
    history: b('/attendance/history'),
    mark: b('/attendance/mark'),
    myLeaves: {
      href: b('/attendance/my-leaves'),
      apply: b('/attendance/my-leaves/apply'),
    },
    regularizations: b('/attendance/regularizations'),
    settings: b('/attendance/settings'),
    detail: (id: string | number) => ({ href: b(`/attendance/${id}`) }),
  },

  chat: {
    href: b('/chat'),
    detail: (roomId: string | number) => ({ href: b(`/chat/${roomId}`) }),
  },

  documentIngestion: {
    href: b('/document-ingestion'),
    companyProfile: b('/document-ingestion/company-profile'),
    detail: (id: string | number) => ({ href: b(`/document-ingestion/${id}`) }),
  },

  finance: {
    href: b('/finance'),
    budgets: b('/finance/budgets'),
    chartOfAccounts: b('/finance/chart-of-accounts'),
    costCategories: b('/finance/cost-categories'),
    customerInvoices: b('/finance/customer-invoices'),
    customerPayments: {
      href: b('/finance/customer-payments'),
      detail: (id: string | number) => ({ href: b(`/finance/customer-payments/${id}`) }),
    },
    expenses: {
      href: b('/finance/expenses'),
      new: b('/finance/expenses/new'),
      detail: (id: string | number) => ({
        href: b(`/finance/expenses/${id}`),
        edit: b(`/finance/expenses/${id}/edit`),
      }),
    },
    gstDocumentsIssued: b('/finance/gst-documents-issued'),
    invoices: {
      href: b('/finance/invoices'),
      new: b('/finance/invoices/new'),
      detail: (id: string | number) => ({
        href: b(`/finance/invoices/${id}`),
        edit: b(`/finance/invoices/${id}/edit`),
      }),
    },
    journalEntries: b('/finance/journal-entries'),
    payables: b('/finance/payables'),
    paymentReversals: b('/finance/payment-reversals'),
    payments: {
      href: b('/finance/payments'),
      new: b('/finance/payments/new'),
      detail: (id: string | number) => ({
        href: b(`/finance/payments/${id}`),
        edit: b(`/finance/payments/${id}/edit`),
      }),
    },
    receipts: {
      href: b('/finance/receipts'),
      new: b('/finance/receipts/new'),
      detail: (id: string | number) => ({
        href: b(`/finance/receipts/${id}`),
        edit: b(`/finance/receipts/${id}/edit`),
      }),
    },
    settings: b('/finance/settings'),
  },

  inspections: {
    href: b('/inspections'),
    billing: {
      href: b('/inspections/billing'),
      bills: {
        href: b('/inspections/billing/bills'),
        detail: (id: string | number) => ({ href: b(`/inspections/billing/bills/${id}`) }),
      },
      contracts: {
        href: b('/inspections/billing/contracts'),
        detail: (id: string | number) => ({ href: b(`/inspections/billing/contracts/${id}`) }),
      },
      projects: {
        href: b('/inspections/billing/projects'),
        detail: (id: string | number) => ({ href: b(`/inspections/billing/projects/${id}`) }),
      },
    },
    checklists: {
      href: b('/inspections/checklists'),
      detail: (id: string | number) => ({ href: b(`/inspections/checklists/${id}`) }),
    },
    ncr: {
      href: b('/inspections/ncr'),
      detail: (id: string | number) => ({ href: b(`/inspections/ncr/${id}`) }),
    },
    new: b('/inspections/new'),
    observations: b('/inspections/observations'),
    qaQc: b('/inspections/qa-qc'),
    reports: b('/inspections/reports'),
    safety: b('/inspections/safety'),
    detail: (id: string | number) => ({
      href: b(`/inspections/${id}`),
      edit: b(`/inspections/${id}/edit`),
      run: b(`/inspections/${id}/run`),
    }),
  },

  organizations: {
    href: b('/organizations'),
    new: b('/organizations/new'),
    detail: (id: string | number) => ({
      href: b(`/organizations/${id}`),
      edit: b(`/organizations/${id}/edit`),
    }),
  },

  projects: {
    href: b('/projects'),
    allIssues: b('/projects/all-issues'),
    allProjects: {
      href: b('/projects/all-projects'),
      new: b('/projects/all-projects/new'),
      detail: (id: string | number) => ({
        href: b(`/projects/all-projects/${id}`),
        bim: b(`/projects/all-projects/${id}/bim`),
        compliance: b(`/projects/all-projects/${id}/compliance`),
        edit: b(`/projects/all-projects/${id}/edit`),
        issues: {
          href: b(`/projects/all-projects/${id}/issues`),
          new: b(`/projects/all-projects/${id}/issues/new`),
          detail: (issueId: string | number) => ({
            href: b(`/projects/all-projects/${id}/issues/${issueId}`),
            edit: b(`/projects/all-projects/${id}/issues/${issueId}/edit`),
          }),
        },
        tasks: {
          href: b(`/projects/all-projects/${id}/tasks`),
          new: b(`/projects/all-projects/${id}/tasks/new`),
          detail: (taskId: string | number) => ({
            href: b(`/projects/all-projects/${id}/tasks/${taskId}`),
            edit: b(`/projects/all-projects/${id}/tasks/${taskId}/edit`),
          }),
        },
      }),
    },
    allTasks: b('/projects/all-tasks'),
  },

  resources: {
    href: b('/resources'),
    assets: {
      href: b('/resources/assets'),
      new: b('/resources/assets/new'),
      detail: (id: string | number) => ({
        href: b(`/resources/assets/${id}`),
        edit: b(`/resources/assets/${id}/edit`),
      }),
    },
    goodsReceipts: {
      href: b('/resources/goods-receipts'),
      new: b('/resources/goods-receipts/new'),
      detail: (id: string | number) => ({ href: b(`/resources/goods-receipts/${id}`) }),
    },
    indents: {
      href: b('/resources/indents'),
      new: b('/resources/indents/new'),
      detail: (id: string | number) => ({ href: b(`/resources/indents/${id}`) }),
    },
    materialConsumptions: {
      href: b('/resources/material-consumptions'),
      new: b('/resources/material-consumptions/new'),
      detail: (id: string | number) => ({ href: b(`/resources/material-consumptions/${id}`) }),
    },
    materials: {
      href: b('/resources/materials'),
      allMaterials: b('/resources/materials/all-materials'),
      new: b('/resources/materials/new'),
      detail: (id: string | number) => ({
        href: b(`/resources/materials/${id}`),
        edit: b(`/resources/materials/${id}/edit`),
      }),
    },
    purchaseOrders: {
      href: b('/resources/purchase-orders'),
      new: b('/resources/purchase-orders/new'),
      detail: (id: string | number) => ({ href: b(`/resources/purchase-orders/${id}`) }),
    },
    reversals: {
      href: b('/resources/reversals'),
      detail: (id: string | number) => ({ href: b(`/resources/reversals/${id}`) }),
    },
    stockAdjustments: {
      href: b('/resources/stock-adjustments'),
      new: b('/resources/stock-adjustments/new'),
      detail: (id: string | number) => ({
        href: b(`/resources/stock-adjustments/${id}`),
        edit: b(`/resources/stock-adjustments/${id}/edit`),
      }),
    },
    storageLocations: {
      href: b('/resources/storage-locations'),
      new: b('/resources/storage-locations/new'),
      detail: (id: string | number) => ({
        href: b(`/resources/storage-locations/${id}`),
        edit: b(`/resources/storage-locations/${id}/edit`),
      }),
    },
    transfers: {
      href: b('/resources/transfers'),
      new: b('/resources/transfers/new'),
      detail: (id: string | number) => ({
        href: b(`/resources/transfers/${id}`),
        edit: b(`/resources/transfers/${id}/edit`),
      }),
    },
  },

  settings: {
    href: b('/settings'),
    billing: b('/settings/billing'),
    vision: b('/settings/vision'),
  },

  thirdParty: {
    href: b('/third-party'),
    labour: {
      href: b('/third-party/labour'),
      new: b('/third-party/labour/new'),
      detail: (id: string | number) => ({
        href: b(`/third-party/labour/${id}`),
        edit: b(`/third-party/labour/${id}/edit`),
      }),
    },
    subContracts: {
      href: b('/third-party/sub-contracts'),
      new: b('/third-party/sub-contracts/new'),
      detail: (id: string | number) => ({
        href: b(`/third-party/sub-contracts/${id}`),
        edit: b(`/third-party/sub-contracts/${id}/edit`),
      }),
    },
    vendors: {
      href: b('/third-party/vendors'),
      new: b('/third-party/vendors/new'),
      detail: (id: string | number) => ({
        href: b(`/third-party/vendors/${id}`),
        edit: b(`/third-party/vendors/${id}/edit`),
      }),
    },
  },

  toolboxTalks: {
    href: b('/toolbox-talks'),
    new: b('/toolbox-talks/new'),
    detail: (id: string | number) => ({
      href: b(`/toolbox-talks/${id}`),
      edit: b(`/toolbox-talks/${id}/edit`),
    }),
  },

  workforce: {
    href: b('/workforce'),
    employees: {
      href: b('/workforce/employees'),
      emailChanges: b('/workforce/employees/email-changes'),
      employeeManagement: {
        href: b('/workforce/employees/employee-management'),
        detail: (id: string | number) => ({
          href: b(`/workforce/employees/employee-management/${id}`),
          edit: b(`/workforce/employees/employee-management/${id}/edit`),
        }),
      },
      invitations: {
        href: b('/workforce/employees/invitations'),
        new: b('/workforce/employees/invitations/new'),
        detail: (id: string | number) => ({ href: b(`/workforce/employees/invitations/${id}`) }),
      },
    },
    leaves: {
      href: b('/workforce/leaves'),
      manage: {
        href: b('/workforce/leaves/manage'),
        balance: b('/workforce/leaves/manage/balance'),
        calendar: b('/workforce/leaves/manage/calendar'),
        holidays: b('/workforce/leaves/manage/holidays'),
        policies: b('/workforce/leaves/manage/policies'),
        requests: {
          href: b('/workforce/leaves/manage/requests'),
          detail: (id: string | number) => ({ href: b(`/workforce/leaves/manage/requests/${id}`) }),
        },
      },
    },
  },
} as const;

export type Routes = typeof routes;
