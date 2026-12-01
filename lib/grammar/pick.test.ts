import { describe, it, expect } from "vitest";
import { pickTopCategories } from "./pick";

const NOW = new Date("2026-12-02T10:00:00Z");
const daysAgo = (d: number) => new Date(NOW.getTime() - d * 86_400_000).toISOString();

describe("pickTopCategories", () => {
  it("ranks the last 14 days by frequency and ignores older mistakes", () => {
    const mistakes = [
      ...Array.from({ length: 4 }, () => ({ category: "articles", created_at: daysAgo(1) })),
      ...Array.from({ length: 2 }, () => ({ category: "past-simple", created_at: daysAgo(3) })),
      ...Array.from({ length: 5 }, () => ({ category: "modals", created_at: daysAgo(20) })),
    ];
    expect(pickTopCategories(mistakes, NOW)).toEqual(["articles", "past-simple"]);
  });

  it("breaks ties by the most recent mistake", () => {
    const mistakes = [
      { category: "plurals", created_at: daysAgo(5) },
      { category: "future", created_at: daysAgo(1) },
    ];
    expect(pickTopCategories(mistakes, NOW)).toEqual(["future", "plurals"]);
  });

  it("returns at most n categories", () => {
    const mistakes = ["a", "b", "c", "d"].map((category) => ({ category, created_at: daysAgo(1) }));
    expect(pickTopCategories(mistakes, NOW, 3)).toHaveLength(3);
  });

  it("returns [] with no mistakes", () => {
    expect(pickTopCategories([], NOW)).toEqual([]);
  });
});
