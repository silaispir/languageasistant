import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { GrammarTestView } from "./GrammarTestView";

beforeEach(() => vi.unstubAllGlobals());

describe("<GrammarTestView>", () => {
  it("checks each answer right away, then submits and shows the score", async () => {
    const bodies: { action: string; answers?: unknown; index?: number }[] = [];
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
            : body.action === "check"
              ? body.index === 0
                ? { correct: true, expected: "have", explanation_tr: "I → have" }
                : { correct: false, expected: "went", explanation_tr: "go → went" }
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
    await user.click(screen.getByRole("button", { name: /kontrol et/i }));
    expect(await screen.findByRole("status")).toHaveClass("good");
    await user.click(screen.getByRole("button", { name: /devam/i }));

    await user.type(screen.getByRole("textbox"), "goed");
    await user.click(screen.getByRole("button", { name: /kontrol et/i }));
    expect(await screen.findByText(/yanlış 😿/i)).toBeInTheDocument();
    expect(screen.getByText("go → went")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /sonucu gör/i }));

    expect(await screen.findByLabelText("Puan: 1/2")).toBeInTheDocument();
    expect(bodies.map((b) => b.action)).toEqual(["create", "check", "check", "submit"]);
    expect(bodies[3]).toEqual({ action: "submit", testId: "g1", answers: [1, "goed"] });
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
