import type { HTMLAttributes } from "react";

type Variant = "panel" | "bubble-bot" | "bubble-me" | "note";

type Props = HTMLAttributes<HTMLDivElement> & { variant?: Variant };

export function PixelBox({ variant = "panel", className = "", ...rest }: Props) {
  return <div className={`px-${variant} ${className}`.trim()} {...rest} />;
}
