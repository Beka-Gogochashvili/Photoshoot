import assert from "node:assert/strict";
import { test } from "node:test";
import { allowRequest, UPLOADS } from "./rate-limit.ts";

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const start = 1_000_000;

test("sixth request in a minute blocks for exactly 15 minutes", () => {
  for (let i = 0; i < 5; i++) assert.equal(allowRequest("a", start + i * SECOND), true);
  const blockedAt = start + 5 * SECOND;
  assert.equal(allowRequest("a", blockedAt), false);
  assert.equal(allowRequest("a", blockedAt + 15 * MINUTE - 1), false); // trying again does not extend the block
  assert.equal(allowRequest("a", blockedAt + 15 * MINUTE), true);
});

test("the minute slides, so older requests stop counting", () => {
  for (let i = 0; i < 5; i++) assert.equal(allowRequest("b", start + i * 10 * SECOND), true);
  assert.equal(allowRequest("b", start + MINUTE), true);
  assert.equal(allowRequest("b", start + MINUTE + 1), false);
});

test("one visitor's block does not affect another", () => {
  for (let i = 0; i < 6; i++) allowRequest("c", start);
  assert.equal(allowRequest("c", start), false);
  assert.equal(allowRequest("d", start), true);
});

test("uploads allow 20 in 10 minutes, then block for 15", () => {
  for (let i = 0; i < 20; i++) assert.equal(allowRequest("e", start + i * 20 * SECOND, UPLOADS), true);
  const blockedAt = start + 9 * MINUTE;
  assert.equal(allowRequest("e", blockedAt, UPLOADS), false);
  assert.equal(allowRequest("e", blockedAt + 15 * MINUTE, UPLOADS), true);
});
