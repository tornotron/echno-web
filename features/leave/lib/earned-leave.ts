/**
 * Earned Leave helpers for the settings card, the balance panel and the
 * encashment screens: reading the settings form, formatting a rate and a
 * month, and finding the Earned Leave balance among an employee's balances.
 */
import type {
  EarnedLeaveSettings,
  LeaveBalance,
  LeaveEncashment,
  UpdateEarnedLeaveSettingsRequest,
} from '@tornotron/echno-core/leave/types';
import { EncashmentStatus } from '@tornotron/echno-core/leave/types';

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

/**
 * A day figure as the server sent it, up to two decimals, without trailing
 * zeros. Accrual credits can be quarter days, so they are not rounded to a
 * half day here.
 */
export function formatDayFigure(days: number): string {
  return String(Math.round(days * 100) / 100);
}

/** `Jan 2027` for a period year and month (1 to 12). */
export function formatPeriod(year: number, month: number): string {
  return `${MONTHS[month - 1] ?? month} ${year}`;
}

/** `Jan 2027` for a `YYYY-MM-DD` date, or `''` when there is none. */
export function formatMonthOf(isoDate: string | undefined): string {
  if (!isoDate) return '';
  const [year, month] = isoDate.split('-').map(Number);
  if (!year || !month) return isoDate;
  return formatPeriod(year, month);
}

/** `0.5 days for every 20 days worked`. */
export function formatAccrualRate(
  accrualDays: number,
  accrualPerDaysWorked: number
): string {
  const credited = formatDayFigure(accrualDays);
  const per = formatDayFigure(accrualPerDaysWorked);
  return `${credited} ${credited === '1' ? 'day' : 'days'} for every ${per} ${per === '1' ? 'day' : 'days'} worked`;
}

/** The employee's balance under the Earned Leave policy, if they have one. */
export function findEarnedLeaveBalance(
  balances: readonly LeaveBalance[] | undefined,
  leavePolicyId: number | undefined
): LeaveBalance | undefined {
  if (!balances || !leavePolicyId) return undefined;
  return balances.find((b) => b.leavePolicyId === leavePolicyId);
}

/** Whether a list holds a request still waiting for a decision. */
export function hasPendingEncashment(
  requests: readonly LeaveEncashment[] | undefined
): boolean {
  return (requests ?? []).some((r) => r.status === EncashmentStatus.PENDING);
}

/** The settings form as typed: numbers stay text until saved. */
export interface EarnedLeaveSettingsForm {
  leavePolicyId: string;
  accrualEnabled: boolean;
  accrualDays: string;
  accrualPerDaysWorked: string;
  encashmentEnabled: boolean;
  encashmentThreshold: string;
  encashmentMaxDaysPerRequest: string;
}

/** Fills the form from saved settings. */
export function settingsToForm(
  settings: EarnedLeaveSettings
): EarnedLeaveSettingsForm {
  return {
    leavePolicyId: settings.leavePolicyId ? String(settings.leavePolicyId) : '',
    accrualEnabled: settings.accrualEnabled,
    accrualDays: String(settings.accrualDays),
    accrualPerDaysWorked: String(settings.accrualPerDaysWorked),
    encashmentEnabled: settings.encashmentEnabled,
    encashmentThreshold: String(settings.encashmentThreshold),
    encashmentMaxDaysPerRequest:
      settings.encashmentMaxDaysPerRequest === undefined
        ? ''
        : String(settings.encashmentMaxDaysPerRequest),
  };
}

const isHalfDayStep = (n: number) => Number.isInteger(n * 2);

/**
 * Reads the form into the request the server saves, with the server's own
 * limits, so a mistake is named before the round trip. A blank cap means no
 * cap.
 *
 * @returns The request, or the first problem found.
 */
export function formToSettingsRequest(
  form: EarnedLeaveSettingsForm
):
  | { request: UpdateEarnedLeaveSettingsRequest; error?: undefined }
  | { request?: undefined; error: string } {
  const policyId = form.leavePolicyId ? Number(form.leavePolicyId) : undefined;
  if ((form.accrualEnabled || form.encashmentEnabled) && !policyId) {
    return { error: 'Choose the leave policy that is your Earned Leave.' };
  }

  const accrualDays = Number(form.accrualDays);
  if (!form.accrualDays.trim() || !(accrualDays >= 0.25 && accrualDays <= 31)) {
    return { error: 'Days credited must be between 0.25 and 31.' };
  }
  const per = Number(form.accrualPerDaysWorked);
  if (!Number.isInteger(per) || per < 1 || per > 366) {
    return { error: 'Days worked must be a whole number from 1 to 366.' };
  }
  const threshold = Number(form.encashmentThreshold);
  if (
    !form.encashmentThreshold.trim() ||
    !(threshold >= 0 && threshold <= 1000)
  ) {
    return {
      error: 'The encashment threshold must be between 0 and 1000 days.',
    };
  }

  let cap: number | null = null;
  if (form.encashmentMaxDaysPerRequest.trim()) {
    cap = Number(form.encashmentMaxDaysPerRequest);
    if (!(cap >= 0.5 && cap <= 1000) || !isHalfDayStep(cap)) {
      return {
        error:
          'The most days per request must be in half days, from 0.5 to 1000, or left blank for no cap.',
      };
    }
  }

  return {
    request: {
      leavePolicyId: policyId ?? null,
      accrualEnabled: form.accrualEnabled,
      accrualDays,
      accrualPerDaysWorked: per,
      encashmentEnabled: form.encashmentEnabled,
      encashmentThreshold: threshold,
      encashmentMaxDaysPerRequest: cap,
    },
  };
}

/**
 * Checks the days typed into an encashment request against the most the
 * employee may ask for.
 *
 * @returns The problem, or `undefined` when the days can be sent.
 */
export function encashmentDaysError(
  raw: string,
  maxDays: number
): string | undefined {
  if (!raw.trim()) return 'Enter the days to encash.';
  const days = Number(raw);
  if (!Number.isFinite(days) || days < 0.5)
    return 'Ask for at least half a day.';
  if (!isHalfDayStep(days)) return 'Use whole or half days.';
  if (days > maxDays)
    return `You can ask for at most ${formatDayFigure(maxDays)} days.`;
  return undefined;
}
