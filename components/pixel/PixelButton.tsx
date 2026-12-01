import type { ButtonHTMLAttributes } from "react";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { secondary?: boolean };

export function PixelButton({ secondary, className = "", ...rest }: Props) {
  return (
    <button
      className={`px-button ${secondary ? "secondary" : ""} ${className}`.trim()}
      {...rest}
    />
  );
}
