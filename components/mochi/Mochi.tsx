"use client";

import { useEffect, useRef, useState } from "react";
import { PALETTE, SPRITES, type MochiMood } from "./sprites";

type Props = { mood: MochiMood; scale?: number; className?: string };

function draw(canvas: HTMLCanvasElement, mood: MochiMood, scale: number) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  SPRITES[mood].forEach((row, y) => {
    [...row].forEach((ch, x) => {
      const color = PALETTE[ch];
      if (!color) return;
      ctx.fillStyle = color;
      ctx.fillRect(x * scale, y * scale, scale, scale);
    });
  });
}

export function Mochi({ mood, scale = 3, className }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [blinking, setBlinking] = useState(false);

  // Idle Mochi blinks roughly every 4 seconds.
  useEffect(() => {
    if (mood !== "idle") return;
    let timeout: ReturnType<typeof setTimeout>;
    const interval = setInterval(() => {
      setBlinking(true);
      timeout = setTimeout(() => setBlinking(false), 180);
    }, 4000);
    return () => {
      clearInterval(interval);
      clearTimeout(timeout);
    };
  }, [mood]);

  const shown: MochiMood = mood === "idle" && blinking ? "blink" : mood;

  useEffect(() => {
    if (ref.current) draw(ref.current, shown, scale);
  }, [shown, scale]);

  const size = 16 * scale;
  return (
    <canvas
      ref={ref}
      width={size}
      height={size}
      className={className}
      style={{ imageRendering: "pixelated", display: "block" }}
      role="img"
      aria-label="Mochi"
    />
  );
}
