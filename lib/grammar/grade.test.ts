import { describe, it, expect } from "vitest";
import { gradeGapLocal, gradeMcq, normalizeGap, shouldSuggestRetest } from "./grade";

describe("normalizeGap", () => {
  it("lowercases, trims, collapses spaces and drops trailing punctuation", () => {
    expect(normalizeGap(" Went. ")).toBe("went");
    expect(normalizeGap("Have   BEEN!")).toBe("have been");
  });
});

describe("gradeGapLocal", () => {
  const q = { answer: "went" };
  it("accepts a normalised match", () => {
    expect(gradeGapLocal(q, "WENT")).toBe(true);
  });
  it("defers anything else to the AI", () => {
    expect(gradeGapLocal(q, "go")).toBe("ask_ai");
  });
  it("marks a blank answer wrong without asking the AI", () => {
    expect(gradeGapLocal(q, "   ")).toBe(false);
  });
});

describe("gradeMcq", () => {
  it("compares with answerIndex", () => {
    expect(gradeMcq({ answerIndex: 2 }, 2)).toBe(true);
    expect(gradeMcq({ answerIndex: 2 }, 1)).toBe(false);
    expect(gradeMcq({ answerIndex: 2 }, null)).toBe(false);
  });
});

describe("shouldSuggestRetest", () => {
  it("suggests at 7/8 and above", () => {
    expect(shouldSuggestRetest(7, 8)).toBe(true);
    expect(shouldSuggestRetest(6, 8)).toBe(false);
  });
});
