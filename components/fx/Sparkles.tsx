const ICONS = ["✨", "💖", "⭐", "🌸", "✨", "💕", "⭐", "🎉"];

/** A one-shot burst of little icons flying outwards. Remount (change `key`) to replay. */
export function Sparkles({ count = 10, distance = 70 }: { count?: number; distance?: number }) {
  return (
    <div className="sparkles" aria-hidden>
      {Array.from({ length: count }, (_, i) => {
        const angle = (i / count) * Math.PI * 2;
        const d = distance * (i % 2 ? 0.75 : 1);
        return (
          <span
            key={i}
            style={
              {
                "--dx": `${Math.round(Math.cos(angle) * d)}px`,
                "--dy": `${Math.round(Math.sin(angle) * d)}px`,
                "--rot": `${i % 2 ? -200 : 200}deg`,
                animationDelay: `${(i % 3) * 40}ms`,
              } as React.CSSProperties
            }
          >
            {ICONS[i % ICONS.length]}
          </span>
        );
      })}
    </div>
  );
}
