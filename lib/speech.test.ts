import { describe, it, expect } from "vitest";
import { speakableText } from "./speech";

describe("speakableText", () => {
  it("drops emoji and decorations so TTS doesn't read them", () => {
    expect(speakableText("Hi! I'm Mochi 🐾 How was your day? ✿")).toBe("Hi! I'm Mochi How was your day?");
  });
});
