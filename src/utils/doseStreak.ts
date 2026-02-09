/**
 * Utilities for medication dose streak based on dose logs.
 * Streak = consecutive days (from today backward) with at least one dose logged.
 */

export interface DoseLog {
  id: string;
  medicationId: string;
  scheduledTime: string;
  loggedAt: string;
  penalized?: boolean;
}

/** Dates that have a penalized dose - these break the streak */
export function getDatesWithPenalties(doseLogs: DoseLog[]): Set<string> {
  const dates = new Set<string>();
  for (const log of doseLogs) {
    if (!log.penalized) continue;
    dates.add(toDateKey(new Date(log.loggedAt)));
  }
  return dates;
}

/** Get unique dates that count toward streak: valid doses only, excluding any date with a penalty */
export function getDatesWithDoses(doseLogs: DoseLog[]): Set<string> {
  const penaltyDates = getDatesWithPenalties(doseLogs);
  const dates = new Set<string>();
  for (const log of doseLogs) {
    if (log.penalized) continue;
    const key = toDateKey(new Date(log.loggedAt));
    if (penaltyDates.has(key)) continue; // penalty on this day breaks it
    dates.add(key);
  }
  return dates;
}

function toDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Compute consecutive streak (days from today backward with at least one dose) */
export function getStreakFromDoses(doseLogs: DoseLog[]): number {
  const datesWithDoses = getDatesWithDoses(doseLogs);
  if (datesWithDoses.size === 0) return 0;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  let streak = 0;
  let d = new Date(today);

  while (datesWithDoses.has(toDateKey(d))) {
    streak++;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}

/** Get last N days for display (oldest first) */
export function getLastNDates(n: number): Date[] {
  const result: Date[] = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    result.push(d);
  }
  return result;
}
