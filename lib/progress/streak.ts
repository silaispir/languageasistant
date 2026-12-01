/** Shifts a "YYYY-MM-DD" calendar day by `delta` days (pure date math, no time zone). */
function shiftDay(day: string, delta: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

/**
 * Consecutive practice days ending today, or yesterday if today has no practice yet.
 * `days` and `today` are Istanbul calendar days (see istanbulDay).
 */
export function computeStreak(days: string[], today: string): number {
  const set = new Set(days);
  let cursor = set.has(today) ? today : shiftDay(today, -1);
  let streak = 0;
  while (set.has(cursor)) {
    streak += 1;
    cursor = shiftDay(cursor, -1);
  }
  return streak;
}
