"use client";

import Link from "next/link";
import { useState } from "react";
import type { MochiMood } from "@/components/mochi/sprites";
import { Mochi } from "@/components/mochi/Mochi";
import { AppHeader } from "@/components/nav/AppHeader";
import { PixelButton } from "@/components/pixel/PixelButton";
import type { Level } from "@/lib/ai/schemas";
import type { GrammarResult, PublicGrammarQuestion } from "@/lib/grammar/handleGrammar";

type Answer = number | string | null;
type Phase =
  | { name: "intro" }
  | { name: "loading" }
  | { name: "question"; index: number }
  | { name: "grading" }
  | { name: "result"; results: GrammarResult[]; score: number; suggestRetest: boolean };

async function post(body: unknown) {
  const res = await fetch("/api/grammar", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return { status: res.status, json: await res.json().catch(() => ({})) };
}

export function GrammarTestView({ level }: { level: Level | null }) {
  const [phase, setPhase] = useState<Phase>({ name: "intro" });
  const [testId, setTestId] = useState<string | null>(null);
  const [questions, setQuestions] = useState<PublicGrammarQuestion[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [error, setError] = useState<string | null>(null);

  async function create() {
    setError(null);
    setPhase({ name: "loading" });
    const res = await post({ action: "create" });
    if (res.status !== 200) {
      setError(
        res.status === 429
          ? "Bugünkü hakkın doldu. Yarın yeni bir test yapalım! ✿"
          : "Test hazırlanamadı, tekrar dene.",
      );
      setPhase({ name: "intro" });
      return;
    }
    setTestId(res.json.testId);
    setQuestions(res.json.questions);
    setCategories(res.json.categories);
    setAnswers(res.json.questions.map(() => null));
    setPhase({ name: "question", index: 0 });
  }

  async function submit(final: Answer[]) {
    setError(null);
    setPhase({ name: "grading" });
    const res = await post({ action: "submit", testId, answers: final });
    if (res.status !== 200) {
      setError("Puanlanamadı, tekrar dene.");
      setPhase({ name: "question", index: questions.length - 1 });
      return;
    }
    setPhase({ name: "result", ...res.json });
  }

  function answer(index: number, value: Answer) {
    setAnswers((a) => a.map((v, i) => (i === index ? value : v)));
  }

  function next(index: number) {
    if (index + 1 < questions.length) setPhase({ name: "question", index: index + 1 });
    else void submit(answers);
  }

  const mood: MochiMood =
    phase.name === "loading" || phase.name === "grading" ? "thinking" : phase.name === "result" ? "happy" : "idle";

  return (
    <div style={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}>
      <AppHeader mood={mood} level={level} />
      <div style={{ flex: 1, overflowY: "auto", padding: 14, display: "flex", flexDirection: "column", gap: 12 }}>
        {error && <div className="px-note">{error}</div>}

        {phase.name === "intro" && (
          <div className="px-panel" style={{ padding: 20, display: "grid", gap: 14, justifyItems: "center", textAlign: "center" }}>
            <Mochi mood="idle" scale={6} />
            <div className="px-title">Gramer testi</div>
            <p style={{ margin: 0 }}>
              8 soru{level ? ` (${level})` : ""}. Sohbetlerde en çok zorlandığın konulardan hazırlıyorum.
            </p>
            <PixelButton onClick={() => void create()}>Teste başla</PixelButton>
          </div>
        )}

        {phase.name === "intro" && (
          <div className="px-panel" style={{ padding: 16, display: "grid", gap: 10, justifyItems: "center", textAlign: "center" }}>
            <div className="px-title" style={{ fontSize: 10 }}>
              Seviye testi
            </div>
            <p style={{ margin: 0 }}>
              {level ? `Şu anki seviyen: ${level}. ` : "Henüz seviyen yok. "}
              Kısa sohbet + 7 soruyla seviyeni (A1–C1) belirliyorum.
            </p>
            <Link href="/placement" className="px-button secondary" style={{ textDecoration: "none" }}>
              {level ? "Seviyemi yeniden ölç" : "Seviyemi belirle"}
            </Link>
          </div>
        )}

        {(phase.name === "loading" || phase.name === "grading") && (
          <div className="px-bubble-bot" style={{ alignSelf: "flex-start" }}>
            {phase.name === "loading" ? "Sorular hazırlanıyor..." : "Cevapların kontrol ediliyor..."}
          </div>
        )}

        {phase.name === "question" && (
          <>
            <div className="px-note" style={{ fontSize: "0.9em" }}>
              {categories.length > 0
                ? `Bu test şunlardan geliyor: ${categories.join(", ")}`
                : "Seviyene göre genel test"}
            </div>
            <QuestionStep
              question={questions[phase.index]}
              number={phase.index + 1}
              total={questions.length}
              value={answers[phase.index]}
              onChange={(v) => answer(phase.index, v)}
              onNext={() => next(phase.index)}
            />
          </>
        )}

        {phase.name === "result" && (
          <>
            <div className="px-panel" style={{ padding: 16, display: "grid", gap: 10, justifyItems: "center" }}>
              <div className="px-title">
                Puan: {phase.score}/{phase.results.length}
              </div>
              {phase.suggestRetest && (
                <Link href="/placement" className="px-button" style={{ textDecoration: "none" }}>
                  Seviye testini tekrar dene
                </Link>
              )}
            </div>
            {phase.results.map((r, i) => (
              <div key={i} className={r.correct ? "px-bubble-bot" : "px-note"} data-testid="result-row">
                <div>
                  {i + 1}. {r.correct ? "✓ Doğru" : "✗ Yanlış"}
                </div>
                {!r.correct && (
                  <>
                    <div>
                      Doğrusu: <ins>{r.expected}</ins>
                    </div>
                    <div>{r.explanation_tr}</div>
                  </>
                )}
              </div>
            ))}
            <PixelButton onClick={() => void create()}>Yeni test</PixelButton>
          </>
        )}
      </div>
    </div>
  );
}

function QuestionStep(props: {
  question: PublicGrammarQuestion;
  number: number;
  total: number;
  value: Answer;
  onChange: (v: Answer) => void;
  onNext: () => void;
}) {
  const { question, number, total, value, onChange, onNext } = props;
  const answered = question.type === "mcq" ? value !== null : typeof value === "string" && value.trim() !== "";
  const last = number === total;

  return (
    <div className="px-bubble-bot" style={{ display: "grid", gap: 10 }}>
      <div className="px-title" style={{ fontSize: 9 }}>
        Soru {number}/{total}
      </div>
      {question.type === "mcq" ? (
        <>
          <div>{question.prompt}</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
            {question.options.map((option, i) => (
              <button
                key={i}
                type="button"
                aria-pressed={value === i}
                onClick={() => onChange(i)}
                style={{
                  fontFamily: "var(--font-text)",
                  fontSize: 19,
                  padding: "6px 8px",
                  border: "3px solid var(--ink)",
                  background: value === i ? "var(--me)" : "#fff",
                  cursor: "pointer",
                  textAlign: "left",
                }}
              >
                {option}
              </button>
            ))}
          </div>
        </>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (answered) onNext();
          }}
          style={{ display: "grid", gap: 8 }}
        >
          <div>{question.sentence}</div>
          <input
            aria-label="Boşluğa gelecek kelime"
            value={typeof value === "string" ? value : ""}
            onChange={(e) => onChange(e.target.value)}
            maxLength={80}
            autoFocus
            style={{ border: "3px solid var(--ink)", padding: 8, background: "#fff" }}
          />
        </form>
      )}
      <PixelButton disabled={!answered} onClick={onNext}>
        {last ? "Bitir" : "Sonraki"}
      </PixelButton>
    </div>
  );
}
