import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { PlacementView } from "./PlacementView";

const questions = Array.from({ length: 7 }, (_, i) => ({
  prompt: `Question ${i + 1} ___`,
  options: [`a${i}`, `b${i}`, `c${i}`, `d${i}`],
  category: "articles",
}));

beforeEach(() => vi.unstubAllGlobals());

describe("<PlacementView>", () => {
  it("runs 8 chats and 7 questions, then shows the level", async () => {
    const calls: { action: string; answers?: unknown }[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string, init: RequestInit) => {
        const body = JSON.parse(init.body as string);
        calls.push(body);
        const json =
          body.action === "start"
            ? { testId: "t1", questions }
            : body.action === "chat"
              ? { reply: `reply ${calls.length}`, corrections: [] }
              : { level: "B1", summary_tr: "Güzel gidiyorsun." };
        return { status: 200, json: async () => json };
      }),
    );

    const user = userEvent.setup();
    render(<PlacementView />);
    await screen.findByPlaceholderText("Type here...");

    // Plan: chat, chat, q1, chat, q2, ... chat, q7, done.
    for (let round = 0; round < 8; round++) {
      await user.type(screen.getByRole("textbox"), `message ${round}{Enter}`);
      await screen.findByText(`reply ${calls.length}`);
      if (round >= 1) {
        expect(screen.getAllByTestId("question-card")).toHaveLength(round);
        expect(screen.getByRole("textbox")).toBeDisabled();
        await user.click(screen.getByRole("button", { name: `b${round - 1}` }));
      }
    }

    expect(await screen.findByText("Güzel gidiyorsun.")).toBeInTheDocument();
    expect(calls.filter((c) => c.action === "chat")).toHaveLength(8);
    const finish = calls.find((c) => c.action === "finish");
    expect(finish?.answers).toEqual([1, 1, 1, 1, 1, 1, 1]);
  });

  it("locks the input and keeps no orphan bubble on 429", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string, init: RequestInit) => {
        const body = JSON.parse(init.body as string);
        if (body.action === "start") return { status: 200, json: async () => ({ testId: "t1", questions }) };
        return { status: 429, json: async () => ({ error: "daily_limit" }) };
      }),
    );
    const user = userEvent.setup();
    render(<PlacementView />);
    await screen.findByPlaceholderText("Type here...");
    await user.type(screen.getByRole("textbox"), "hello{Enter}");

    expect(await screen.findByText(/yarın devam edelim/i)).toBeInTheDocument();
    expect(screen.getByRole("textbox")).toBeDisabled();
    expect(screen.queryByText("hello")).not.toBeInTheDocument();
  });

  it("shows the limit message when starting at the limit", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({ status: 429, json: async () => ({ error: "daily_limit" }) })));
    render(<PlacementView />);
    expect(await screen.findByText(/yarın devam edelim/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /tekrar dene/i })).not.toBeInTheDocument();
  });
});
