import Link from "next/link";
import { CountUp } from "@/components/fx/CountUp";
import { AppHeader } from "@/components/nav/AppHeader";
import type { Level } from "@/lib/ai/schemas";

export type ProgressData = {
  level: Level | null;
  levelTestedAt: string | null;
  streak: number;
  topMistakes: { category: string; count: number }[];
  recentTests: { score: number; total: number; date: string }[];
};

function Section({ title, delay = 0, children }: { title: string; delay?: number; children: React.ReactNode }) {
  return (
    <section className="px-panel anim-pop" style={{ padding: 14, display: "grid", gap: 10, animationDelay: `${delay}ms` }}>
      <h2 className="px-title" style={{ margin: 0, fontSize: 10 }}>
        {title}
      </h2>
      {children}
    </section>
  );
}

const dateFmt = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", timeZone: "Europe/Istanbul" });

export function ProgressView({ data }: { data: ProgressData }) {
  const max = Math.max(1, ...data.topMistakes.map((m) => m.count));
  return (
    <div style={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}>
      <AppHeader level={data.level} />
      <div style={{ flex: 1, overflowY: "auto", padding: 14, display: "grid", gap: 14, alignContent: "start" }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
          <Section title="Seviye">
            <div style={{ fontFamily: "var(--font-pixel)", fontSize: 24 }}>{data.level ?? "?"}</div>
            {data.levelTestedAt && <small>{dateFmt.format(new Date(data.levelTestedAt))}</small>}
          </Section>
          <Section title="Seri" delay={100}>
            <div style={{ fontFamily: "var(--font-pixel)", fontSize: 18 }}>
              <span className="anim-flicker">🔥</span> <CountUp to={data.streak} />
            </div>
            <small>{data.streak === 1 ? "gün" : "gün üst üste"}</small>
          </Section>
        </div>

        <Section title="En sık hatalar" delay={200}>
          {data.topMistakes.length === 0 ? (
            <p style={{ margin: 0 }}>Henüz hata kaydı yok. Sohbet ettikçe burası dolacak!</p>
          ) : (
            data.topMistakes.map((m, i) => (
              <div key={m.category} style={{ display: "grid", gap: 2 }}>
                <span>
                  {m.category} · {m.count}
                </span>
                <div style={{ height: 14, border: "3px solid var(--ink)", background: "#fff" }}>
                  <div
                    className="anim-fill"
                    style={{
                      height: "100%",
                      width: `${(m.count / max) * 100}%`,
                      background: "var(--accent)",
                      animationDelay: `${400 + i * 120}ms`,
                    }}
                  />
                </div>
              </div>
            ))
          )}
        </Section>

        <Section title="Son testler" delay={300}>
          {data.recentTests.length === 0 ? (
            <p style={{ margin: 0 }}>Henüz gramer testi yok.</p>
          ) : (
            data.recentTests.map((t, i) => (
              <div key={i} style={{ display: "flex", justifyContent: "space-between" }}>
                <span>{dateFmt.format(new Date(t.date))}</span>
                <span>
                  {"⭐".repeat(t.score / t.total >= 0.85 ? 3 : t.score / t.total >= 0.6 ? 2 : t.score > 0 ? 1 : 0)}{" "}
                  {t.score}/{t.total}
                </span>
              </div>
            ))
          )}
        </Section>

        <Link href="/placement" className="px-button secondary" style={{ textDecoration: "none", textAlign: "center" }}>
          Seviye testini tekrar et
        </Link>
      </div>
    </div>
  );
}
