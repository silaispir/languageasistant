import { describe, it, expect } from "vitest";
import { topCategoryCounts } from "./summary";

describe("topCategoryCounts", () => {
  it("returns the n most frequent categories with counts, highest first", () => {
    const cats = ["a", "b", "a", "c", "a", "b", "d", "e", "f"].map((category) => ({ category }));
    expect(topCategoryCounts(cats, 3)).toEqual([
      { category: "a", count: 3 },
      { category: "b", count: 2 },
      { category: "c", count: 1 },
    ]);
  });
  it("handles no mistakes", () => {
    expect(topCategoryCounts([], 5)).toEqual([]);
  });
});
