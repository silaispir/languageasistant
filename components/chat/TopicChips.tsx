export const TOPICS = [
  { id: "daily life", label: "Günlük hayat" },
  { id: "travel", label: "Seyahat" },
  { id: "job interview", label: "İş görüşmesi" },
  { id: "movies and series", label: "Film/dizi" },
] as const;

type Props = { value: string | null; onChange: (topic: string | null) => void };

export function TopicChips({ value, onChange }: Props) {
  return (
    <div style={{ display: "flex", gap: 6, overflowX: "auto", padding: "8px 10px" }}>
      {TOPICS.map((t) => {
        const active = value === t.id;
        return (
          <button
            key={t.id}
            type="button"
            aria-pressed={active}
            className="chip"
            onClick={() => onChange(active ? null : t.id)}
            style={{
              flexShrink: 0,
              fontFamily: "var(--font-text)",
              fontSize: 18,
              padding: "2px 8px",
              border: "3px solid var(--ink)",
              background: active ? "var(--accent)" : "#fff",
              color: active ? "#fff" : "var(--ink)",
              cursor: "pointer",
            }}
          >
            {t.label}
          </button>
        );
      })}
    </div>
  );
}
