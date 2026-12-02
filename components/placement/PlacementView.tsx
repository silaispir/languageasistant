"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { MessageBubble } from "@/components/chat/MessageBubble";
import type { UiMessage } from "@/components/chat/types";
import { Sparkles } from "@/components/fx/Sparkles";
import { Mochi } from "@/components/mochi/Mochi";
import type { MochiMood } from "@/components/mochi/sprites";
import { AppHeader } from "@/components/nav/AppHeader";
import { PixelButton } from "@/components/pixel/PixelButton";
import type { ChatTurn, Level } from "@/lib/ai/schemas";
import { MAX_MESSAGE_CHARS } from "@/lib/chat/validate";
import { placementPlan } from "@/lib/placement/flow";
import type { PublicMcq } from "@/lib/placement/handlePlacement";
import { QuestionCard } from "./QuestionCard";

type Item = { type: "msg"; msg: UiMessage } | { type: "mcq"; index: number };
type Result = { level: Level; summary_tr: string };

const LIMIT_MESSAGE = "Bugünkü hakkın doldu. Yarın devam edelim! ✿";

const INTRO: UiMessage = {
  role: "assistant",
  content: "Hi! I'm Mochi 🐾 Let's chat a little so I can learn your level. Tell me about yourself!",
  corrections: [],
};

async function post(body: unknown) {
  const res = await fetch("/api/placement", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return { status: res.status, json: await res.json().catch(() => ({})) };
}

export function PlacementView() {
  const plan = useMemo(() => placementPlan(), []);
  const [testId, setTestId] = useState<string | null>(null);
  const [questions, setQuestions] = useState<PublicMcq[]>([]);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [items, setItems] = useState<Item[]>([{ type: "msg", msg: INTRO }]);
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [mood, setMood] = useState<MochiMood>("thinking");
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [limited, setLimited] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ behavior: "smooth" });
  }, [items, result, error]);

  function applyStart(res: { status: number; json: { testId: string; questions: PublicMcq[] } }) {
    if (res.status === 429) {
      hitLimit();
      return;
    }
    if (res.status !== 200) {
      setError("Sorular hazırlanamadı.");
      setMood("idle");
      return;
    }
    setTestId(res.json.testId);
    setQuestions(res.json.questions);
    setAnswers(res.json.questions.map(() => null));
    setMood("idle");
  }

  useEffect(() => {
    let cancelled = false;
    post({ action: "start" }).then((res) => {
      if (!cancelled) applyStart(res);
    });
    return () => {
      cancelled = true;
    };
    // Runs once on mount; applyStart only calls state setters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const current = plan[step];

  function hitLimit() {
    setLimited(true);
    setError(LIMIT_MESSAGE);
    setMood("idle");
  }

  function retryStart() {
    setError(null);
    setMood("thinking");
    void post({ action: "start" }).then(applyStart);
  }

  /** Moves to the next step: shows its question card, or finishes the test. */
  function advance(latestAnswers: (number | null)[]) {
    const next = step + 1;
    setStep(next);
    const s = plan[next];
    if (s?.type === "mcq") setItems((l) => [...l, { type: "mcq", index: s.index }]);
    if (s?.type === "done") void finish(latestAnswers);
  }

  async function sendChat() {
    const text = draft.trim();
    if (!testId || !text || text.length > MAX_MESSAGE_CHARS || busy) return;
    setDraft("");
    setItems((l) => [...l, { type: "msg", msg: { role: "user", content: text, corrections: [] } }]);
    await chat(text);
  }

  async function chat(text: string) {
    setBusy(true);
    setError(null);
    setMood("thinking");
    const res = await post({ action: "chat", testId, text });
    setBusy(false);
    if (res.status === 429) {
      hitLimit();
      setItems((l) => l.slice(0, -1));
      return;
    }
    if (res.status !== 200) {
      setError("Mochi'nin bağlantısı koptu.");
      setMood("idle");
      setDraft(text);
      setItems((l) => l.slice(0, -1));
      return;
    }
    const turn = res.json as ChatTurn;
    setItems((l) => [...l, { type: "msg", msg: { role: "assistant", content: turn.reply, corrections: turn.corrections } }]);
    setMood("idle");
    advance(answers);
  }

  function choose(index: number, option: number) {
    const next = answers.map((v, i) => (i === index ? option : v));
    setAnswers(next);
    advance(next);
  }

  async function finish(finalAnswers: (number | null)[]) {
    setBusy(true);
    setError(null);
    setMood("thinking");
    const res = await post({ action: "finish", testId, answers: finalAnswers });
    setBusy(false);
    if (res.status !== 200) {
      setError("Sonuç hesaplanamadı.");
      setMood("idle");
      return;
    }
    setResult(res.json as Result);
    setMood("happy");
  }

  if (result) {
    return (
      <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
        <AppHeader mood="happy" level={result.level} />
        <div style={{ flex: 1, display: "grid", placeItems: "center", padding: 20 }}>
          <div className="px-panel anim-pop" style={{ padding: 24, display: "grid", gap: 16, justifyItems: "center", textAlign: "center" }}>
            <Sparkles count={14} distance={110} />
            <div className="anim-jump">
              <Mochi mood="happy" scale={7} />
            </div>
            <div className="px-title">Seviyen</div>
            <div
              className="anim-pop"
              style={{
                animationDelay: "300ms",
                fontFamily: "var(--font-pixel)",
                fontSize: 32,
                background: "var(--head)",
                border: "4px solid var(--ink)",
                padding: "12px 18px",
              }}
            >
              {result.level}
            </div>
            <p style={{ margin: 0 }}>{result.summary_tr}</p>
            <Link href="/chat" className="px-button" style={{ textDecoration: "none" }}>
              Sohbete başla
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const awaitingChat = current?.type === "chat";
  const progress = Math.min(step, plan.length - 1);

  return (
    <div style={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}>
      <AppHeader mood={mood} level={null} />
      <div style={{ padding: "8px 10px" }}>
        <div style={{ height: 12, border: "3px solid var(--ink)", background: "#fff" }}>
          <div
            style={{
              height: "100%",
              width: `${(progress / (plan.length - 1)) * 100}%`,
              background: "var(--accent)",
              transition: "width 0.5s cubic-bezier(0.2, 0.9, 0.3, 1.2)",
            }}
          />
        </div>
      </div>
      <div style={{ flex: 1, overflowY: "auto", padding: 12, display: "flex", flexDirection: "column", gap: 10 }}>
        {items.map((it, i) =>
          it.type === "msg" ? (
            <MessageBubble key={i} message={it.msg} />
          ) : (
            <QuestionCard
              key={i}
              number={it.index + 1}
              question={questions[it.index]}
              chosen={answers[it.index] ?? null}
              onChoose={(o) => choose(it.index, o)}
            />
          ),
        )}
        {busy && (
          <div className="px-bubble-bot" style={{ alignSelf: "flex-start" }}>
            ...
          </div>
        )}
        {error && (
          <div className="px-note" style={{ display: "grid", gap: 6 }}>
            {error}
            {!testId && !limited && (
              <PixelButton secondary onClick={retryStart}>
                Tekrar dene
              </PixelButton>
            )}
            {current?.type === "done" && (
              <PixelButton secondary onClick={() => void finish(answers)}>
                Tekrar dene
              </PixelButton>
            )}
          </div>
        )}
        <div ref={endRef} />
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendChat();
        }}
        style={{ display: "flex", gap: 8, padding: 10, borderTop: "4px solid var(--ink)", background: "var(--soft)" }}
      >
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void sendChat();
            }
          }}
          disabled={!awaitingChat || !testId || busy || limited}
          rows={1}
          aria-label="Mesaj"
          placeholder={awaitingChat ? "Type here..." : "Soruyu cevapla ↑"}
          style={{ flex: 1, resize: "none", border: "3px solid var(--ink)", padding: 8, background: "#fff" }}
        />
        <PixelButton
          type="submit"
          disabled={!awaitingChat || !testId || busy || limited || !draft.trim() || draft.trim().length > MAX_MESSAGE_CHARS}
        >
          Gönder
        </PixelButton>
      </form>
    </div>
  );
}
