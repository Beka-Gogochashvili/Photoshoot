import assert from "node:assert/strict";
import { test } from "node:test";
import { joinOpacity, ringPlace } from "./film-place.ts";

test("fifteen sleeves stand on both sides of the middle one, any number of turns away", () => {
  assert.deepEqual([0, 1, 7, 8, 14].map((i) => ringPlace(i, 0, 15)), [0, 1, 7, -7, -1]);
  assert.equal(ringPlace(14, -31, 15), 0);
  assert.equal(ringPlace(0, 44.5, 15), 0.5);
});

test("one to seven sleeves: whole at rest, each in its own place, gone where the ring closes", () => {
  for (let count = 1; count <= 7; count++) {
    for (let position = -count; position <= count; position++) {
      const places = Array.from({ length: count }, (_, i) => ringPlace(i, position, count));
      assert.equal(new Set(places).size, count);
      assert.ok(places.includes(0));
      for (const place of places) assert.equal(joinOpacity(place, count), 1);
    }
    const jump = ringPlace(0, Math.ceil(count / 2) - 0.501, count);
    const landed = ringPlace(0, Math.ceil(count / 2) - 0.499, count);
    assert.ok(joinOpacity(jump, count) < 0.01 && joinOpacity(landed, count) < 0.01);
  }
});
