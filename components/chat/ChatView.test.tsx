import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ChatView } from "./ChatView";

function mockFetch(status: number, body: unknown) {
  const fn = vi.fn().mockResolvedValue({ ok: status < 400, status, json: async () => body });
  vi.stubGlobal("fetch", fn);
  return fn;
}

async function send(text: string) {
  const user = userEvent.setup();
  await user.type(screen.getByRole("textbox"), text);
  await user.click(screen.getByRole("button", { name: /gönder/i }));
}

beforeEach(() => vi.unstubAllGlobals());

describe("<ChatView>", () => {
  it("celebrates a mistake-free message, but not old history", async () => {
    mockFetch(200, { reply: "Great! Tell me more.", corrections: [] });
    render(
      <ChatView initialMessages={[{ role: "assistant", content: "old reply", corrections: [] }]} level="A2" />,
    );
    expect(screen.queryByText(/hatasız/i)).not.toBeInTheDocument();
    await send("I went to the park");
    expect(await screen.findByText("Great! Tell me more.")).toBeInTheDocument();
    expect(screen.getAllByText(/hatasız/i)).toHaveLength(1);
  });

  it("shows corrections under the assistant reply", async () => {
    mockFetch(200, {
      reply: "Fun! What did you watch?",
      corrections: [
        { wrong: "goed", correct: "went", explanation_tr: "go düzensiz fiil", category: "past-simple" },
        { wrong: "a cinema", correct: "the cinema", explanation_tr: "belirli yer", category: "articles" },
      ],
    });
    render(<ChatView initialMessages={[]} level="B1" />);
    await send("I goed to a cinema");

    expect(await screen.findByText("Fun! What did you watch?")).toBeInTheDocument();
    expect(screen.getAllByTestId("correction-note")).toHaveLength(2);
    expect(screen.getByText("went")).toBeInTheDocument();
  });

  it("posts the text and selected topic to /api/chat", async () => {
    const fetchFn = mockFetch(200, { reply: "ok", corrections: [] });
    render(<ChatView initialMessages={[]} level="B1" />);
    await userEvent.setup().click(screen.getByRole("button", { name: /seyahat/i }));
    await send("hello");
    await screen.findByText("ok");
    const [url, init] = fetchFn.mock.calls[0];
    expect(url).toBe("/api/chat");
    expect(JSON.parse(init.body)).toEqual({ text: "hello", topic: "travel" });
  });

  it("keeps the user message and shows retry on 502", async () => {
    const fetchFn = mockFetch(502, { error: "ai_failed" });
    render(<ChatView initialMessages={[]} level="B1" />);
    await send("hello there");

    expect(await screen.findByText(/bağlantısı koptu/i)).toBeInTheDocument();
    expect(screen.getByText("hello there")).toBeInTheDocument();

    fetchFn.mockResolvedValue({ ok: true, status: 200, json: async () => ({ reply: "Back!", corrections: [] }) });
    await userEvent.setup().click(screen.getByRole("button", { name: /tekrar dene/i }));
    expect(await screen.findByText("Back!")).toBeInTheDocument();
    expect(screen.getAllByText("hello there")).toHaveLength(1);
  });

  it("disables input on 429", async () => {
    mockFetch(429, { error: "daily_limit" });
    render(<ChatView initialMessages={[]} level="B1" />);
    await send("hi");
    expect(await screen.findByText(/yarın görüşürüz/i)).toBeInTheDocument();
    expect(screen.getByRole("textbox")).toBeDisabled();
  });

  it("disables send above 1000 chars", async () => {
    render(<ChatView initialMessages={[]} level="B1" />);
    const box = screen.getByRole("textbox");
    await userEvent.setup().click(box);
    await userEvent.setup().paste("a".repeat(1001));
    await waitFor(() => expect(screen.getByRole("button", { name: /gönder/i })).toBeDisabled());
  });
});
