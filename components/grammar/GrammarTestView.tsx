"use client";

import Link from "next/link";
import { useState } from "react";
import { CountUp } from "@/components/fx/CountUp";
import { Sparkles } from "@/components/fx/Sparkles";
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

const PRAISE = ["Harika! 🎉", "Süpersin! ✨", "Aferin! 💖", "Mükemmel! ⭐", "Bravo! 🌸"];
const COMFORT = ["Olsun, öğreniyoruz! 🐾", "Az kaldı! 💪", "Bir dahakine! ✿"];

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
  const [feedback, setFeedback] = useState<GrammarResult | null>(null);
  const [checking, setChecking] = useState(false);
  const [combo, setCombo] = useState(0);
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
    setFeedback(null);
    setCombo(0);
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

  async function check(index: number) {
    setChecking(true);
    setError(null);
    const res = await post({ action: "check", testId, index, answer: answers[index] });
    setChecking(false);
    if (res.status !== 200) {
      // No instant feedback this time; the final score still counts it.
      next(index);
      return;
    }
    const result = res.json as GrammarResult;
    setFeedback(result);
    setCombo((c) => (result.correct ? c + 1 : 0));
  }

  function next(index: number) {
    setFeedback(null);
    if (index + 1 < questions.length) setPhase({ name: "question", index: index + 1 });
    else void submit(answers);
  }

  const mood: MochiMood =
    phase.name === "loading" || phase.name === "grading" || checking
      ? "thinking"
      : phase.name === "result" || feedback?.correct
        ? "happy"
        : "idle";

  const done = phase.name === "question" ? phase.index + (feedback ? 1 : 0) : 0;

  return (
    <div style={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}>
      <AppHeader mood={mood} level={level} />

      {phase.name === "question" && (
        <div style={{ padding: "8px 10px", display: "flex", gap: 8, alignItems: "center" }}>
          <div style={{ flex: 1, height: 14, border: "3px solid var(--ink)", background: "#fff" }} aria-hidden>
            <div
              style={{
                height: "100%",
                width: `${(done / questions.length) * 100}%`,
                background: "var(--accent)",
                transition: "width 0.5s cubic-bezier(0.2, 0.9, 0.3, 1.2)",
              }}
            />
          </div>
          {combo >= 2 && (
            <span key={combo} className="anim-pop" style={{ fontFamily: "var(--font-pixel)", fontSize: 9 }}>
              <span className="anim-flicker">🔥</span>
              {combo}
            </span>
          )}
        </div>
      )}

      <div style={{ flex: 1, overflowY: "auto", padding: 14, display: "flex", flexDirection: "column", gap: 12 }}>
        {error && <div className="px-note anim-shake">{error}</div>}

        {phase.name === "intro" && (
          <>
            <div
              className="px-panel anim-pop"
              style={{ padding: 20, display: "grid", gap: 14, justifyItems: "center", textAlign: "center" }}
            >
              <div className="anim-float">
                <Mochi mood="idle" scale={6} />
              </div>
              <div className="px-title">Gramer testi</div>
              <p style={{ margin: 0 }}>
                8 soru{level ? ` (${level})` : ""}. Sohbetlerde en çok zorlandığın konulardan hazırlıyorum.
              </p>
              <PixelButton className="anim-pulse" onClick={() => void create()}>
                Teste başla
              </PixelButton>
            </div>
            <div
              className="px-panel anim-pop"
              style={{
                padding: 16,
                display: "grid",
                gap: 10,
                justifyItems: "center",
                textAlign: "center",
                animationDelay: "120ms",
              }}
            >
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
          </>
        )}

        {(phase.name === "loading" || phase.name === "grading") && (
          <div style={{ display: "grid", justifyItems: "center", gap: 10, paddingTop: 30 }}>
            <div className="anim-bounce">
              <Mochi mood="thinking" scale={6} />
            </div>
            <div className="px-bubble-bot">
              {phase.name === "loading" ? "Sorular hazırlanıyor..." : "Cevapların kontrol ediliyor..."}
            </div>
          </div>
        )}

        {phase.name === "question" && (
          <>
            <div className="px-note" style={{ fontSize: "0.9em" }}>
              {categories.length > 0 ? `Bu test şunlardan geliyor: ${categories.join(", ")}` : "Seviyene göre genel test"}
            </div>
            <QuestionStep
              key={phase.index}
              question={questions[phase.index]}
              number={phase.index + 1}
              total={questions.length}
              value={answers[phase.index]}
              feedback={feedback}
              onChange={(v) => answer(phase.index, v)}
              onCheck={() => void check(phase.index)}
            />
          </>
        )}

        {phase.name === "result" && <ResultView phase={phase} onAgain={() => void create()} />}
      </div>

      {phase.name === "question" && (
        <FeedbackBar
          feedback={feedback}
          checking={checking}
          answered={isAnswered(questions[phase.index], answers[phase.index])}
          last={phase.index + 1 === questions.length}
          onCheck={() => void check(phase.index)}
          onNext={() => next(phase.index)}
        />
      )}
    </div>
  );
}

function isAnswered(q: PublicGrammarQuestion | undefined, value: Answer) {
  if (!q) return false;
  return q.type === "mcq" ? value !== null : typeof value === "string" && value.trim() !== "";
}

function FeedbackBar(props: {
  feedback: GrammarResult | null;
  checking: boolean;
  answered: boolean;
  last: boolean;
  onCheck: () => void;
  onNext: () => void;
}) {
  const { feedback, checking, answered, last, onCheck, onNext } = props;
  if (!feedback) {
    return (
      <div style={{ padding: 12, borderTop: "4px solid var(--ink)", background: "var(--soft)", display: "grid" }}>
        <PixelButton disabled={!answered || checking} onClick={onCheck} style={{ padding: 14 }}>
          {checking ? "Bakıyorum..." : "Kontrol et"}
        </PixelButton>
      </div>
    );
  }
  const good = feedback.correct;
  // Stable pick per answer so re-renders don't change the message.
  const pool = good ? PRAISE : COMFORT;
  const msg = pool[(feedback.expected.length + feedback.explanation_tr.length) % pool.length];
  return (
    <div className={`feedback ${good ? "good" : "bad"}`} role="status">
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        {good && <Sparkles count={10} distance={60} />}
        <span className="px-title anim-pop" style={{ fontSize: 12 }}>
          {good ? msg : "Yanlış 😿"}
        </span>
      </div>
      {!good && (
        <>
          <div>
            Doğrusu: <ins style={{ fontWeight: "bold", textDecoration: "none", color: "#2e7d32" }}>{feedback.expected}</ins>
          </div>
          <div>{feedback.explanation_tr}</div>
          <div style={{ opacity: 0.8 }}>{msg}</div>
        </>
      )}
      <PixelButton autoFocus onClick={onNext} style={{ padding: 14 }}>
        {last ? "Sonucu gör" : "Devam"}
      </PixelButton>
    </div>
  );
}

function ResultView({
  phase,
  onAgain,
}: {
  phase: Extract<Phase, { name: "result" }>;
  onAgain: () => void;
}) {
  const total = phase.results.length;
  const ratio = total ? phase.score / total : 0;
  const stars = ratio >= 0.85 ? 3 : ratio >= 0.6 ? 2 : ratio > 0 ? 1 : 0;
  return (
    <>
      <div
        className="px-panel anim-pop"
        style={{ padding: 18, display: "grid", gap: 10, justifyItems: "center", textAlign: "center" }}
      >
        {stars >= 2 && <Sparkles count={14} distance={110} />}
        <div className="anim-jump">
          <Mochi mood="happy" scale={6} />
        </div>
        <div style={{ display: "flex", gap: 6, fontSize: 30 }} aria-label={`${stars} yıldız`}>
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="anim-pop"
              style={{ animationDelay: `${300 + i * 200}ms`, filter: i < stars ? undefined : "grayscale(1) opacity(0.35)" }}
            >
              ⭐
            </span>
          ))}
        </div>
        <div className="px-title" aria-label={`Puan: ${phase.score}/${total}`}>
          Puan: <CountUp to={phase.score} />/{total}
        </div>
        <div>{stars === 3 ? "Muhteşemsin! 🎉" : stars === 2 ? "Çok iyi gidiyorsun! ✨" : "Pratik yaptıkça gelişeceksin 🐾"}</div>
        {phase.suggestRetest && (
          <Link href="/placement" className="px-button" style={{ textDecoration: "none" }}>
            Seviye testini tekrar dene
          </Link>
        )}
      </div>
      {phase.results.map((r, i) => (
        <div
          key={i}
          className={`${r.correct ? "px-bubble-bot" : "px-note"} anim-pop`}
          style={{ animationDelay: `${500 + i * 70}ms` }}
          data-testid="result-row"
        >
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
      <PixelButton onClick={onAgain}>Yeni test</PixelButton>
    </>
  );
}

function QuestionStep(props: {
  question: PublicGrammarQuestion;
  number: number;
  total: number;
  value: Answer;
  feedback: GrammarResult | null;
  onChange: (v: Answer) => void;
  onCheck: () => void;
}) {
  const { question, number, total, value, feedback, onChange, onCheck } = props;
  const locked = feedback !== null;
  const answered = isAnswered(question, value);

  return (
    <div
      key={feedback ? (feedback.correct ? "good" : "bad") : "open"}
      className={`px-bubble-bot ${feedback && !feedback.correct ? "anim-shake" : "anim-pop"}`}
      style={{ display: "grid", gap: 10 }}
    >
      <div className="px-title" style={{ fontSize: 9 }}>
        Soru {number}/{total}
      </div>
      {question.type === "mcq" ? (
        <>
          <div>{question.prompt}</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
            {question.options.map((option, i) => {
              const chosen = value === i;
              const bg = !chosen
                ? "#fff"
                : feedback
                  ? feedback.correct
                    ? "#a8e6a0"
                    : "#ffadb9"
                  : "var(--me)";
              return (
                <button
                  key={i}
                  type="button"
                  aria-pressed={chosen}
                  disabled={locked}
                  onClick={() => onChange(i)}
                  className={chosen && !feedback ? "anim-pop" : undefined}
                  style={{
                    fontFamily: "var(--font-text)",
                    fontSize: 19,
                    padding: "6px 8px",
                    border: "3px solid var(--ink)",
                    boxShadow: chosen ? "none" : "3px 3px 0 var(--ink)",
                    transform: chosen ? "translate(2px, 2px)" : undefined,
                    background: bg,
                    color: "var(--ink)",
                    cursor: locked ? "default" : "pointer",
                    textAlign: "left",
                    transition: "background 0.2s",
                  }}
                >
                  {option}
                </button>
              );
            })}
          </div>
        </>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (answered && !locked) onCheck();
          }}
          style={{ display: "grid", gap: 8 }}
        >
          <div>{question.sentence}</div>
          <input
            aria-label="Boşluğa gelecek kelime"
            value={typeof value === "string" ? value : ""}
            onChange={(e) => onChange(e.target.value)}
            readOnly={locked}
            maxLength={80}
            autoFocus
            style={{
              border: "3px solid var(--ink)",
              padding: 8,
              background: feedback ? (feedback.correct ? "#d7f7c8" : "#ffd6dc") : "#fff",
            }}
          />
        </form>
      )}
    </div>
  );
}
