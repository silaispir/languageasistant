const ISTANBUL = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Istanbul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Calendar day ("YYYY-MM-DD") in Europe/Istanbul. Used for quota and streaks. */
export function istanbulDay(now: Date): string {
  return ISTANBUL.format(now);
}

export function isOverLimit(count: number, limit: number): boolean {
  return count >= limit;
}

export function dailyLimit(): number {
  const n = Number(process.env.DAILY_MESSAGE_LIMIT);
  return Number.isFinite(n) && n > 0 ? n : 200;
}

/** Quota units: a chat turn costs 1; generating a whole test costs more. */
export const GENERATION_COST = 3;
