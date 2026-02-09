import { startOfDay, isSameDay } from 'date-fns';
import { SchedulingService, parseFrequencyToTimesPerDay } from '../services/SchedulingService';
import type { Medication } from '../types';
import type { DoseLog } from '../services/medicationStorage';

export type DoseValidationResult =
  | { valid: true }
  | { valid: false; reason: 'not_scheduled' }
  | { valid: false; reason: 'overdose' };

/** Max allowed doses per day for validation (frequency is source of truth) */
const MAX_DOSES_PER_DAY = 6;

/**
 * Validates a dose against the calendar schedule.
 * - not_scheduled: medication is not scheduled for this date (e.g. wrong day for weekly meds)
 * - overdose: patient has already logged the max scheduled doses for this date
 * Allowed doses per day come from frequency (e.g. "Four times daily" = 4), not just saved reminder count.
 * PRN medications are exempt from validation (always valid).
 */
export function validateDose(
  medication: Medication,
  doseLogs: DoseLog[],
  date: Date = new Date()
): DoseValidationResult {
  const freq = (medication.frequency || '').trim();
  if (freq === 'As needed (PRN)') {
    return { valid: true };
  }

  const dayNorm = startOfDay(date);

  if (!SchedulingService.occursOnDate(medication, date)) {
    return { valid: false, reason: 'not_scheduled' };
  }

  const scheduledCount = Math.min(
    Math.max(parseFrequencyToTimesPerDay(medication.frequency), 1),
    MAX_DOSES_PER_DAY
  );

  const loggedCount = doseLogs.filter(
    (log) =>
      log.medicationId === medication.id &&
      isSameDay(new Date(log.loggedAt), dayNorm)
  ).length;

  if (loggedCount >= scheduledCount) {
    return { valid: false, reason: 'overdose' };
  }

  return { valid: true };
}
