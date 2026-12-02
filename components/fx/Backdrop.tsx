const ICONS = ["♥", "★", "✿", "♥", "✦", "☁", "♥", "★", "✿", "✦", "♥", "★"];

/** Soft animated background: panning pastel dots with hearts and stars floating up. */
export function Backdrop() {
  return (
    <div className="backdrop" aria-hidden>
      {ICONS.map((icon, i) => (
        <span
          key={i}
          style={
            {
              left: `${(i * 37 + 5) % 96}%`,
              fontSize: 14 + ((i * 7) % 18),
              color: i % 3 === 0 ? "#ff9cc5" : i % 3 === 1 ? "#c9b8ff" : "#ffb3d1",
              "--t": `${12 + ((i * 5) % 10)}s`,
              "--d": `${-((i * 1.7) % 14)}s`,
              "--sway": `${i % 2 ? -30 : 30}px`,
              "--o": 0.35 + ((i * 13) % 30) / 100,
            } as React.CSSProperties
          }
        >
          {icon}
        </span>
      ))}
    </div>
  );
}
