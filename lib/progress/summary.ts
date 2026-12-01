/** Most frequent categories with counts; ties keep first-seen order (input is newest first). */
export function topCategoryCounts(
  mistakes: { category: string }[],
  n: number,
): { category: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const m of mistakes) counts.set(m.category, (counts.get(m.category) ?? 0) + 1);
  return [...counts.entries()]
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, n);
}
