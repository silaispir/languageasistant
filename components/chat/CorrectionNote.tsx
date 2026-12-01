import type { Correction } from "@/lib/ai/schemas";

export function CorrectionNote({ correction }: { correction: Correction }) {
  return (
    <div className="px-note" data-testid="correction-note" style={{ marginTop: 6, fontSize: "0.92em" }}>
      💡 <s>{correction.wrong}</s> → <ins>{correction.correct}</ins>
      <div>{correction.explanation_tr}</div>
    </div>
  );
}
