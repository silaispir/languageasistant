import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SpeakView } from "./SpeakView";

beforeEach(() => vi.unstubAllGlobals());

describe("<SpeakView>", () => {
  it("falls back to typing without a microphone and asks for a spoken-style reply", async () => {
    const fetchFn = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ reply: "Nice! What else?", corrections: [] }),
    });
    vi.stubGlobal("fetch", fetchFn);
    render(<SpeakView level={null} />);

    const user = userEvent.setup();
    await user.type(screen.getByRole("textbox"), "I like cats");
    await user.click(screen.getByRole("button", { name: /gönder/i }));

    expect(await screen.findByText("Nice! What else?")).toBeInTheDocument();
    expect(JSON.parse(fetchFn.mock.calls[0][1].body)).toEqual({ text: "I like cats", spoken: true });
  });
});
