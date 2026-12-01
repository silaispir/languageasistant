export const MAX_MESSAGE_CHARS = 1000;

export type ValidateResult = { ok: true; text: string } | { ok: false; error: "empty" | "too_long" };

export function validateMessage(text: unknown): ValidateResult {
  if (typeof text !== "string") return { ok: false, error: "empty" };
  const trimmed = text.trim();
  if (trimmed === "") return { ok: false, error: "empty" };
  if (trimmed.length > MAX_MESSAGE_CHARS) return { ok: false, error: "too_long" };
  return { ok: true, text: trimmed };
}
