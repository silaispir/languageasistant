import { describe, it, expect } from "vitest";
import { placementPlan } from "./flow";

describe("placementPlan", () => {
  it("has 8 chat steps, 7 mcq steps in order, then done", () => {
    const plan = placementPlan();
    expect(plan.filter((s) => s.type === "chat")).toHaveLength(8);
    const mcq = plan.filter((s) => s.type === "mcq");
    expect(mcq.map((s) => (s.type === "mcq" ? s.index : -1))).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(plan.at(-1)).toEqual({ type: "done" });
    expect(plan.slice(0, 3).map((s) => s.type)).toEqual(["chat", "chat", "mcq"]);
  });
});
