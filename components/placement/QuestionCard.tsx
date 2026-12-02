"use client";

import type { PublicMcq } from "@/lib/placement/handlePlacement";

type Props = {
  question: PublicMcq;
  number: number;
  chosen: number | null;
  onChoose: (index: number) => void;
};

export function QuestionCard({ question, number, chosen, onChoose }: Props) {
  const locked = chosen !== null;
  return (
    <div className="px-bubble-bot anim-pop" style={{ alignSelf: "stretch", display: "grid", gap: 8 }} data-testid="question-card">
      <div className="px-title" style={{ fontSize: 9 }}>
        Soru {number}
      </div>
      <div>{question.prompt}</div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
        {question.options.map((option, i) => (
          <button
            key={i}
            type="button"
            disabled={locked}
            onClick={() => onChoose(i)}
            aria-pressed={chosen === i}
            className={chosen === i ? "anim-pop" : undefined}
            style={{
              fontFamily: "var(--font-text)",
              fontSize: 19,
              padding: "6px 8px",
              border: "3px solid var(--ink)",
              background: chosen === i ? "var(--me)" : "#fff",
              cursor: locked ? "default" : "pointer",
              opacity: locked && chosen !== i ? 0.55 : 1,
              textAlign: "left",
            }}
          >
            {option}
          </button>
        ))}
      </div>
    </div>
  );
}
