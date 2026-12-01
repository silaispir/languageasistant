export type AiErrorKind = "refusal" | "parse" | "api";

export class AiError extends Error {
  readonly kind: AiErrorKind;
  constructor(
    kind: AiErrorKind,
    message: string,
    options?: { cause?: unknown },
  ) {
    super(message, options);
    this.name = "AiError";
    this.kind = kind;
  }
}

/**
 * Runs a structured-output call and normalises every failure into an AiError:
 * API/network errors → "api", refusals → "refusal", missing parse → "parse".
 */
export async function runParsed<T>(
  call: () => Promise<{ stop_reason: string | null; parsed_output: T | null }>,
): Promise<T> {
  let res: { stop_reason: string | null; parsed_output: T | null };
  try {
    res = await call();
  } catch (e) {
    throw new AiError("api", "Claude request failed", { cause: e });
  }
  if (res.stop_reason === "refusal")
    throw new AiError("refusal", "Claude declined the request");
  if (res.parsed_output == null)
    throw new AiError("parse", "Claude returned no parsable output");
  return res.parsed_output;
}
