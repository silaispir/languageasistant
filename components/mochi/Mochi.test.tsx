import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { Mochi } from "./Mochi";

describe("<Mochi>", () => {
  it("renders a canvas sized 16*scale", () => {
    const { container } = render(<Mochi mood="idle" scale={3} />);
    const canvas = container.querySelector("canvas")!;
    expect(canvas.width).toBe(48);
    expect(canvas.height).toBe(48);
  });
});
