"use client";

import { useEffect, useRef, useState } from "react";
import type { MochiMood } from "@/components/mochi/sprites";
import { TypingDots } from "@/components/fx/TypingDots";
import { AppHeader } from "@/components/nav/AppHeader";
import { PixelButton } from "@/components/pixel/PixelButton";
import type { ChatTurn, Level } from "@/lib/ai/schemas";
import { MAX_MESSAGE_CHARS } from "@/lib/chat/validate";
import { speak, stopSpeaking } from "@/lib/speech";
import { MessageBubble } from "./MessageBubble";
import { TopicChips } from "./TopicChips";
import type { UiMessage } from "./types";

type Props = { initialMessages: UiMessage[]; level: Level | null };
type Status = "idle" | "sending" | "failed" | "limit";

export function ChatView({ initialMessages, level }: Props) {
  const [messages, setMessages] = useState<UiMessage[]>(initialMessages);
  const [draft, setDraft] = useState("");
  const [topic, setTopic] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [mood, setMood] = useState<MochiMood>("idle");
  const [pending, setPending] = useState<string | null>(null);
  const [voice, setVoice] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Remembered choice; localStorage only exists in the browser.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setVoice(localStorage.getItem("mochi-voice") === "on");
    return stopSpeaking;
  }, []);

  function toggleVoice() {
    const next = !voice;
    setVoice(next);
    localStorage.setItem("mochi-voice", next ? "on" : "off");
    if (!next) stopSpeaking();
  }

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ behavior: "smooth" });
  }, [messages, status]);

  async function request(text: string) {
    setStatus("sending");
    setMood("thinking");
    setPending(text);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(topic ? { text, topic } : { text }),
      });
      if (res.status === 429) {
        setStatus("limit");
        setMood("idle");
        return;
      }
      if (!res.ok) throw new Error(String(res.status));
      const turn = (await res.json()) as ChatTurn;
      setMessages((m) => [...m, { role: "assistant", content: turn.reply, corrections: turn.corrections, fresh: true }]);
      if (voice) speak(turn.reply);
      setPending(null);
      setStatus("idle");
      setMood("happy");
      setTimeout(() => setMood("idle"), 1000);
    } catch {
      setStatus("failed");
      setMood("idle");
    }
  }

  function send() {
    const text = draft.trim();
    if (!text || text.length > MAX_MESSAGE_CHARS || status === "sending") return;
    setMessages((m) => [...m, { role: "user", content: text, corrections: [] }]);
    setDraft("");
    void request(text);
  }

  const tooLong = draft.trim().length > MAX_MESSAGE_CHARS;
  const locked = status === "limit";

  return (
    <div style={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}>
      <AppHeader mood={mood} level={level} />
      <div style={{ display: "flex", alignItems: "center" }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <TopicChips value={topic} onChange={setTopic} />
        </div>
        <button
          type="button"
          onClick={toggleVoice}
          aria-pressed={voice}
          aria-label={voice ? "Sesi kapat" : "Sesi aç"}
          title={voice ? "Mochi sesli konuşuyor" : "Mochi sessiz"}
          style={{
            margin: "0 10px 0 0",
            fontSize: 18,
            padding: "2px 8px",
            border: "3px solid var(--ink)",
            background: voice ? "var(--accent)" : "#fff",
            cursor: "pointer",
          }}
        >
          {voice ? "🔊" : "🔇"}
        </button>
      </div>
      <div
        style={{ flex: 1, overflowY: "auto", padding: 12, display: "flex", flexDirection: "column", gap: 10 }}
      >
        {messages.length === 0 && (
          <div className="px-bubble-bot msg" style={{ alignSelf: "flex-start" }}>
            Hi! I&apos;m Mochi 🐾 How was your day?
          </div>
        )}
        {messages.map((m, i) => (
          <MessageBubble key={i} message={m} />
        ))}
        {status === "sending" && (
          <div className="px-bubble-bot" style={{ alignSelf: "flex-start" }}>
            <TypingDots />
          </div>
        )}
        {status === "failed" && pending && (
          <div className="px-note" style={{ alignSelf: "flex-start", display: "grid", gap: 6 }}>
            Mochi&apos;nin bağlantısı koptu. Mesajın duruyor.
            <PixelButton secondary onClick={() => void request(pending)}>
              Tekrar dene
            </PixelButton>
          </div>
        )}
        {locked && (
          <div className="px-bubble-bot" style={{ alignSelf: "flex-start" }}>
            Bugünlük bu kadar, yarın görüşürüz! ✿
          </div>
        )}
        <div ref={endRef} />
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
        style={{ display: "flex", gap: 8, padding: 10, borderTop: "4px solid var(--ink)", background: "var(--soft)" }}
      >
        <div style={{ flex: 1, display: "grid" }}>
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            disabled={locked}
            rows={1}
            placeholder="Type here..."
            aria-label="Mesaj"
            style={{ resize: "none", border: "3px solid var(--ink)", padding: 8, background: "#fff" }}
          />
          {draft.length > MAX_MESSAGE_CHARS * 0.8 && (
            <small style={{ color: tooLong ? "#c2185b" : undefined }}>
              {draft.trim().length}/{MAX_MESSAGE_CHARS}
            </small>
          )}
        </div>
        <PixelButton type="submit" disabled={locked || tooLong || status === "sending" || !draft.trim()}>
          Gönder
        </PixelButton>
      </form>
    </div>
  );
}
