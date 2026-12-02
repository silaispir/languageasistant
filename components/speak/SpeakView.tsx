"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MessageBubble } from "@/components/chat/MessageBubble";
import { TopicChips } from "@/components/chat/TopicChips";
import type { UiMessage } from "@/components/chat/types";
import { Equalizer } from "@/components/fx/Equalizer";
import { TypingDots } from "@/components/fx/TypingDots";
import { Mochi } from "@/components/mochi/Mochi";
import type { MochiMood } from "@/components/mochi/sprites";
import { AppHeader } from "@/components/nav/AppHeader";
import { PixelButton } from "@/components/pixel/PixelButton";
import type { ChatTurn, Level } from "@/lib/ai/schemas";
import { speak, stopSpeaking, useSpeechInput } from "@/lib/speech";

type Status = "idle" | "sending" | "speaking" | "failed" | "limit";

const GREETING = "Hi! Let's talk. Press the button and tell me about your day!";

export function SpeakView({ level }: { level: Level | null }) {
  const [messages, setMessages] = useState<UiMessage[]>([]);
  const [topic, setTopic] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [typed, setTyped] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ behavior: "smooth" });
  }, [messages, status]);

  useEffect(() => stopSpeaking, []);

  const say = useCallback((text: string) => {
    setStatus("speaking");
    speak(text, () => setStatus((s) => (s === "speaking" ? "idle" : s)));
  }, []);

  const send = useCallback(
    async (text: string) => {
      setMessages((m) => [...m, { role: "user", content: text, corrections: [] }]);
      setStatus("sending");
      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(topic ? { text, topic, spoken: true } : { text, spoken: true }),
        });
        if (res.status === 429) {
          setStatus("limit");
          return;
        }
        if (!res.ok) throw new Error(String(res.status));
        const turn = (await res.json()) as ChatTurn;
        setMessages((m) => [...m, { role: "assistant", content: turn.reply, corrections: turn.corrections, fresh: true }]);
        say(turn.reply);
      } catch {
        setStatus("failed");
      }
    },
    [topic, say],
  );

  const mic = useSpeechInput((text) => void send(text));

  const mood: MochiMood =
    status === "sending" ? "thinking" : status === "speaking" || mic.listening ? "happy" : "idle";
  const busy = status === "sending" || status === "limit";

  return (
    <div style={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}>
      <AppHeader mood={mood} level={level} />
      <TopicChips value={topic} onChange={setTopic} />
      <div style={{ flex: 1, overflowY: "auto", padding: 12, display: "flex", flexDirection: "column", gap: 10 }}>
        <div style={{ display: "grid", justifyItems: "center", gap: 6, padding: "6px 0" }}>
          <div className={status === "speaking" || mic.listening ? "anim-bounce" : "anim-float"}>
            <Mochi mood={mood} scale={6} />
          </div>
          <div style={{ height: 28, display: "grid", placeItems: "center" }}>
            {status === "speaking" ? (
              <Equalizer />
            ) : mic.listening ? (
              <span className="fade-in">👂 dinliyorum</span>
            ) : (
              <span className="px-title" style={{ fontSize: 10 }}>
                Konuşma pratiği
              </span>
            )}
          </div>
        </div>
        {messages.length === 0 && (
          <div className="px-bubble-bot msg" style={{ alignSelf: "flex-start", display: "grid", gap: 6 }}>
            {GREETING}
            <PixelButton secondary onClick={() => say(GREETING)}>
              🔊 Dinle
            </PixelButton>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} style={{ display: "grid", gap: 4, justifyItems: m.role === "user" ? "end" : "start" }}>
            <MessageBubble message={m} />
            {m.role === "assistant" && (
              <button
                type="button"
                onClick={() => say(m.content)}
                aria-label="Tekrar dinle"
                style={{ border: "none", background: "none", cursor: "pointer", fontSize: 18, padding: 0 }}
              >
                🔊 tekrar dinle
              </button>
            )}
          </div>
        ))}
        {status === "sending" && (
          <div className="px-bubble-bot" style={{ alignSelf: "flex-start" }}>
            <TypingDots />
          </div>
        )}
        {status === "failed" && <div className="px-note">Mochi&apos;nin bağlantısı koptu, tekrar konuş.</div>}
        {status === "limit" && <div className="px-note">Bugünlük bu kadar, yarın görüşürüz! ✿</div>}
        {mic.error && <div className="px-note">{mic.error}</div>}
        <div ref={endRef} />
      </div>

      <div style={{ padding: 10, borderTop: "4px solid var(--ink)", background: "var(--soft)", display: "grid", gap: 8 }}>
        {mic.supported ? (
          <>
            <div key={mic.listening ? "on" : "off"} className="fade-in" style={{ minHeight: 22, textAlign: "center" }}>
              {mic.listening ? mic.interim || "Dinliyorum..." : "Butona bas ve İngilizce konuş"}
            </div>
            <div className={`mic-wrap ${mic.listening ? "on" : ""}`}>
              <PixelButton
                onClick={mic.listening ? mic.stop : mic.start}
                disabled={busy}
                style={{ padding: 16, fontSize: 12 }}
              >
                {mic.listening ? "■ Bitir" : "🎤 Konuş"}
              </PixelButton>
            </div>
          </>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const t = typed.trim();
              if (!t || busy) return;
              setTyped("");
              void send(t);
            }}
            style={{ display: "flex", gap: 8 }}
          >
            <input
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              placeholder="Mikrofon desteklenmiyor, yaz..."
              aria-label="Mesaj"
              style={{ flex: 1, border: "3px solid var(--ink)", padding: 8, background: "#fff" }}
            />
            <PixelButton type="submit" disabled={busy || !typed.trim()}>
              Gönder
            </PixelButton>
          </form>
        )}
      </div>
    </div>
  );
}
