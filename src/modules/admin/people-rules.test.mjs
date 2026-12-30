import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";

// people-rules.ts imports "./records" the way the app's bundler wants it; Node needs the extension.
registerHooks({ resolve: (path, context, next) => next(path === "./records" ? "./records.ts" : path, context) });
const { maskIdentifier, parseDispute, purposeOf } = await import("./people-rules.ts");

test("a dispute takes a new status, a note, or both", () => {
  assert.deepEqual(parseDispute("open", "resolved", ""), { from: "open", to: "resolved", note: "" });
  assert.deepEqual(parseDispute("open", "open", " called the host \n"), { from: "open", to: "open", note: "called the host" });
  assert.deepEqual(parseDispute("resolved", "open", ""), { from: "resolved", to: "open", note: "" });
  assert.deepEqual(parseDispute("open", "open", "  "), { error: "nothing" });
});

test("a dispute refuses statuses and notes that aren't valid", () => {
  for (const [from, to, note] of [["open", "closed", ""], ["x", "open", "a"], [{ $ne: null }, "open", "a"], ["open", ["resolved"], ""], ["open", "resolved", null]]) assert.deepEqual(parseDispute(from, to, note), { error: "failed" });
  assert.deepEqual(parseDispute("open", "open", "a".repeat(1001)), { error: "tooLong" });
  assert.equal(parseDispute("open", "open", "a".repeat(1000)).note.length, 1000);
});

test("a verification says what it is for, never its token", () => {
  assert.deepEqual(purposeOf("auth-state:Abc123"), { purpose: "google", email: undefined });
  assert.deepEqual(purposeOf("reset-password:tok3n"), { purpose: "password", email: undefined });
  assert.deepEqual(purposeOf("delete-account-tok3n"), { purpose: "deletion", email: undefined });
  assert.deepEqual(purposeOf("nino@example.test"), { purpose: "email", email: "nino@example.test" });
  assert.deepEqual(purposeOf("64b7f0c2a1b2"), { purpose: "other", email: undefined });
});

test("a verification never shows a token", () => {
  const cases = { "reset-password:tok3n": "reset-password:…", "forget-password-otp-nino@example.test": "forget-password-otp-nino@example.test", "auth-state:Abc": "auth-state:…", "delete-account-tok3n": "delete-account-…", tok3n: "…", "nino@example.test": "nino@example.test" };
  for (const [stored, shown] of Object.entries(cases)) assert.equal(maskIdentifier(stored), shown);
});
