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
});
