import { CorrectionNote } from "./CorrectionNote";
import type { UiMessage } from "./types";

export function MessageBubble({ message }: { message: UiMessage }) {
  const mine = message.role === "user";
  return (
    <div
      className={`${mine ? "px-bubble-me" : "px-bubble-bot"} msg`}
      style={{
        alignSelf: mine ? "flex-end" : "flex-start",
        maxWidth: "85%",
        lineHeight: 1.25,
        whiteSpace: "pre-wrap",
        overflowWrap: "anywhere",
      }}
    >
      {!mine && message.fresh && message.corrections.length === 0 && (
        <div>
          <span className="clean-badge anim-pop" style={{ animationDelay: "250ms" }}>
            ✨ Hatasız!
          </span>
        </div>
      )}
      {message.content}
      {message.corrections.map((c, i) => (
        <CorrectionNote key={i} correction={c} delay={300 + i * 200} />
      ))}
    </div>
  );
}
