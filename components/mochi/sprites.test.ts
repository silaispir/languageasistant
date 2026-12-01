import { describe, it, expect } from "vitest";
import { SPRITES, PALETTE, type MochiMood } from "./sprites";

describe("Mochi sprites", () => {
  it("every sprite is 16x16 and uses only palette keys", () => {
    const moods: MochiMood[] = ["idle", "blink", "thinking", "happy"];
    for (const mood of moods) {
      const grid = SPRITES[mood];
      expect(grid, mood).toHaveLength(16);
      for (const row of grid) {
        expect(row, `${mood}: ${row}`).toHaveLength(16);
        for (const ch of row) {
          expect(ch === "." || ch in PALETTE, `${mood} char ${ch}`).toBe(true);
        }
      }
    }
  });
});
