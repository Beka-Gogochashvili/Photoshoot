import assert from "node:assert/strict";
import { test } from "node:test";
import { ringIndex, ringOffset } from "./ring.ts";

test("five items sit at 0, ±1 and ±2 around the middle one", () => {
  assert.deepEqual([0, 1, 2, 3, 4].map((i) => ringOffset(i, 0, 5)), [0, 1, 2, -2, -1]);
  assert.deepEqual([0, 1, 2, 3, 4].map((i) => ringOffset(i, 4, 5)), [1, 2, -2, -1, 0]);
});

test("positions past either end wrap to the same item", () => {
  assert.equal(ringIndex(-1, 5), 4);
  assert.equal(ringIndex(5, 5), 0);
  assert.equal(ringIndex(-23, 5), 2);
  assert.equal(ringOffset(0, 5, 5), 0);
  assert.equal(ringOffset(4, -11, 5), 0);
});
