import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { GrammarTestView } from "./GrammarTestView";

beforeEach(() => vi.unstubAllGlobals());

describe("<GrammarTestView>", () => {
  it("walks through questions, submits answers and shows results", async () => {
    const bodies: { action: string; answers?: unknown }[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_u: string, init: RequestInit) => {
        const body = JSON.parse(init.body as string);
        bodies.push(body);
        const json =
          body.action === "create"
            ? {
                testId: "g1",
                categories: ["past-simple"],
                questions: [
                  { type: "mcq", prompt: "I ___ a cat.", options: ["has", "have", "is", "am"], category: "x" },
                  { type: "gap", sentence: "Yesterday I ___ home.", category: "past-simple" },
                ],
              }
            : {
                score: 1,
                suggestRetest: false,
                results: [
                  { correct: true, expected: "have", explanation_tr: "I → have" },
                  { correct: false, expected: "went", explanation_tr: "go → went" },
                ],
              };
        return { status: 200, json: async () => json };
      }),
    );

    const user = userEvent.setup();
    render(<GrammarTestView level="B1" />);
    await user.click(screen.getByRole("button", { name: /teste başla/i }));

    expect(await screen.findByText(/past-simple/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "have" }));
    await user.click(screen.getByRole("button", { name: /sonraki/i }));
    await user.type(screen.getByRole("textbox"), "goed");
    await user.click(screen.getByRole("button", { name: /bitir/i }));

    expect(await screen.findByText("Puan: 1/2")).toBeInTheDocument();
    expect(screen.getByText("went")).toBeInTheDocument();
    expect(bodies[1]).toEqual({ action: "submit", testId: "g1", answers: [1, "goed"] });
  });

  it("lets you start the grammar test without a level and offers the level test separately", () => {
    render(<GrammarTestView level={null} />);
    expect(screen.getByRole("button", { name: /teste başla/i })).toBeEnabled();
    expect(screen.getByRole("link", { name: /seviyemi belirle/i })).toHaveAttribute("href", "/placement");
  });

  it("explains the daily limit when creating a test at the limit", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({ status: 429, json: async () => ({ error: "daily_limit" }) })));
    render(<GrammarTestView level="B1" />);
    await userEvent.setup().click(screen.getByRole("button", { name: /teste başla/i }));
    expect(await screen.findByText(/bugünkü hakkın doldu/i)).toBeInTheDocument();
  });
});
