import type {
  CompanyProfile,
  CompanyProfileRequest,
} from '@tornotron/echno-core/document-ingestion/types';

/**
 * The company profile as the editor holds it: every number as the text the
 * person typed, so a half-typed value is kept until they save. `toRequest`
 * turns it back into the saved shape or names the first field that is wrong.
 */
export interface ProfileForm {
  yearsInBusiness: string;
  turnover: { financialYear: string; amount: string }[];
  similarProjects: {
    name: string;
    client: string;
    value: string;
    completedYear: string;
    description: string;
  }[];
  equipment: { name: string; quantity: string; details: string }[];
  personnel: {
    role: string;
    name: string;
    qualification: string;
    experienceYears: string;
  }[];
}

const text = (value: number | string | undefined | null): string =>
  value === undefined || value === null ? '' : String(value);

export function toForm(profile: CompanyProfile | undefined): ProfileForm {
  return {
    yearsInBusiness: text(profile?.yearsInBusiness),
    turnover: (profile?.turnover ?? []).map((t) => ({
      financialYear: t.financialYear,
      amount: text(t.amount),
    })),
    similarProjects: (profile?.similarProjects ?? []).map((p) => ({
      name: p.name,
      client: text(p.client),
      value: text(p.value),
      completedYear: text(p.completedYear),
      description: text(p.description),
    })),
    equipment: (profile?.equipment ?? []).map((e) => ({
      name: e.name,
      quantity: text(e.quantity),
      details: text(e.details),
    })),
    personnel: (profile?.personnel ?? []).map((p) => ({
      role: p.role,
      name: text(p.name),
      qualification: text(p.qualification),
      experienceYears: text(p.experienceYears),
    })),
  };
}

/** The pattern the backend checks a financial year against: 2025, 2025-26 or 2025-2026. */
export const FINANCIAL_YEAR = /^\d{4}(-\d{2}|-\d{4})?$/;

class FormProblem extends Error {}

function num(
  value: string,
  field: string,
  { min, max, whole }: { min: number; max?: number; whole?: boolean }
): number | undefined {
  const trimmed = value.trim();
  if (trimmed === '') return undefined;
  const n = Number(trimmed);
  const bad =
    !Number.isFinite(n) ||
    n < min ||
    (max !== undefined && n > max) ||
    (whole && !Number.isInteger(n));
  if (bad) {
    const range =
      max === undefined ? `${min} or more` : `from ${min} to ${max}`;
    throw new FormProblem(
      `${field}: enter ${whole ? 'a whole number' : 'a number'} ${range}.`
    );
  }
  return n;
}

const opt = (value: string): string | undefined => value.trim() || undefined;

const blankRow = (row: Record<string, string>): boolean =>
  Object.values(row).every((v) => v.trim() === '');

/**
 * The request for `PUT /company-profile`, or the sentence that says which
 * field to fix. Rows left wholly empty are dropped; a row with something in
 * it needs its first column.
 */
export function toRequest(
  form: ProfileForm
): { request: CompanyProfileRequest } | { problem: string } {
  try {
    const request: CompanyProfileRequest = {
      yearsInBusiness:
        num(form.yearsInBusiness, 'Years in business', {
          min: 0,
          max: 500,
          whole: true,
        }) ?? null,
      turnover: form.turnover
        .filter((r) => !blankRow(r))
        .map((r, i) => {
          const year = r.financialYear.trim();
          if (!FINANCIAL_YEAR.test(year)) {
            throw new FormProblem(
              `Turnover row ${i + 1}: write the financial year as 2025-26, 2025-2026 or 2025.`
            );
          }
          const amount = num(r.amount, `Turnover ${year}`, { min: 0 });
          if (amount === undefined) {
            throw new FormProblem(`Turnover ${year}: enter the amount.`);
          }
          return { financialYear: year, amount };
        }),
      similarProjects: form.similarProjects
        .filter((r) => !blankRow(r))
        .map((r, i) => {
          if (!r.name.trim()) {
            throw new FormProblem(`Similar project ${i + 1}: enter its name.`);
          }
          return {
            name: r.name.trim(),
            client: opt(r.client),
            value: num(r.value, `${r.name.trim()} value`, { min: 0 }),
            completedYear: num(r.completedYear, `${r.name.trim()} year`, {
              min: 1900,
              max: 2200,
              whole: true,
            }),
            description: opt(r.description),
          };
        }),
      equipment: form.equipment
        .filter((r) => !blankRow(r))
        .map((r, i) => {
          if (!r.name.trim()) {
            throw new FormProblem(`Equipment row ${i + 1}: enter its name.`);
          }
          return {
            name: r.name.trim(),
            quantity: num(r.quantity, `${r.name.trim()} quantity`, {
              min: 0,
              whole: true,
            }),
            details: opt(r.details),
          };
        }),
      personnel: form.personnel
        .filter((r) => !blankRow(r))
        .map((r, i) => {
          if (!r.role.trim()) {
            throw new FormProblem(`Personnel row ${i + 1}: enter the role.`);
          }
          return {
            role: r.role.trim(),
            name: opt(r.name),
            qualification: opt(r.qualification),
            experienceYears: num(
              r.experienceYears,
              `${r.role.trim()} experience`,
              { min: 0, max: 80, whole: true }
            ),
          };
        }),
    };
    const years = new Set<string>();
    for (const t of request.turnover ?? []) {
      if (years.has(t.financialYear)) {
        return {
          problem: `Turnover: ${t.financialYear} is entered twice.`,
        };
      }
      years.add(t.financialYear);
    }
    return { request };
  } catch (error) {
    if (error instanceof FormProblem) return { problem: error.message };
    throw error;
  }
}
