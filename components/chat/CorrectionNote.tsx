import type { Correction } from "@/lib/ai/schemas";

export function CorrectionNote({ correction, delay = 0 }: { correction: Correction; delay?: number }) {
  return (
    <div
      className="px-note anim-pop"
      data-testid="correction-note"
      style={{ marginTop: 6, fontSize: "0.92em", animationDelay: `${delay}ms` }}
    >
      💡 <s>{correction.wrong}</s> → <ins>{correction.correct}</ins>
      <div>{correction.explanation_tr}</div>
    </div>
  );
}
