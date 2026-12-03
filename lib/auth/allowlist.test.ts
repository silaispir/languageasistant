import { describe, it, expect } from "vitest";
import { isAllowedEmail } from "./allowlist";

describe("isAllowedEmail", () => {
  it("matches ignoring case and spaces", () => {
    expect(isAllowedEmail("Sila@Gmail.com", "sila@gmail.com, x@y.com")).toBe(true);
  });
  it("rejects emails not on the list", () => {
    expect(isAllowedEmail("a@b.com", "sila@gmail.com")).toBe(false);
  });
  it("rejects a missing email", () => {
    expect(isAllowedEmail(undefined, "sila@gmail.com")).toBe(false);
  });
  it("rejects everyone when the list is empty", () => {
    expect(isAllowedEmail("a@b.com", "")).toBe(false);
  });
  it("allows everyone with an email when the list is *", () => {
    expect(isAllowedEmail("friend@mail.com", "*")).toBe(true);
    expect(isAllowedEmail("friend@mail.com", "sila@gmail.com, *")).toBe(true);
  });
  it("still rejects a missing email with *", () => {
    expect(isAllowedEmail(undefined, "*")).toBe(false);
  });
});
