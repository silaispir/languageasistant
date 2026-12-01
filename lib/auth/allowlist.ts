/** True when `email` appears in the comma-separated `allowList` (case/space-insensitive). */
export function isAllowedEmail(email: string | null | undefined, allowList: string): boolean {
  if (!email) return false;
  const wanted = email.trim().toLowerCase();
  return allowList
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .some((e) => e !== "" && e === wanted);
}
