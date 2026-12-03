/**
 * True when `email` appears in the comma-separated `allowList` (case/space-insensitive).
 * A `*` entry allows every signed-in user with an email.
 */
export function isAllowedEmail(email: string | null | undefined, allowList: string): boolean {
  if (!email) return false;
  const wanted = email.trim().toLowerCase();
  return allowList
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .some((e) => e === "*" || (e !== "" && e === wanted));
}
