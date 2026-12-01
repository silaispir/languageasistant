const WINDOW_MS = 14 * 86_400_000;

/** Most frequent mistake categories in the last 14 days; ties go to the most recent. */
export function pickTopCategories(
  mistakes: { category: string; created_at: string }[],
  now: Date,
  n = 3,
): string[] {
  const since = now.getTime() - WINDOW_MS;
  const stats = new Map<string, { count: number; last: number }>();
  for (const m of mistakes) {
    const t = Date.parse(m.created_at);
    if (!(t >= since)) continue;
    const s = stats.get(m.category) ?? { count: 0, last: 0 };
    s.count += 1;
    s.last = Math.max(s.last, t);
    stats.set(m.category, s);
  }
  return [...stats.entries()]
    .sort(([, a], [, b]) => b.count - a.count || b.last - a.last)
    .slice(0, n)
    .map(([category]) => category);
}
