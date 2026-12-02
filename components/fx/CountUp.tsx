"use client";

import { useEffect, useState } from "react";

/** Counts from 0 up to `to` over `ms`, for cute score and stat reveals. */
export function CountUp({ to, ms = 900 }: { to: number; ms?: number }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (to <= 0 || typeof requestAnimationFrame === "undefined") {
      // Nothing to animate (or no animation frames, e.g. tests): show the value.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setN(to);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / ms);
      setN(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, ms]);
  return <>{n}</>;
}
