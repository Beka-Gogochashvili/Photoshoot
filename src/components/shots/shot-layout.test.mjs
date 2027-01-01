import assert from "node:assert/strict";
import { test } from "node:test";
import { layout } from "./shot-layout.ts";

const ratios = [1.5, 0.6, 1, 2, 0.8, 1.33, 0.67, 1.5, 1, 0.75, 1.2];

test("no two photographs of a column overlap, and the wall holds them all", () => {
  for (const all of [true, false]) {
    const { wall, tiles } = layout(ratios, all);
    for (const n of [2, 3, 4]) {
      for (let c = 0; c < n; c++) {
        const column = tiles.filter((t) => t[`--c${n}`] === c);
        column.forEach((t, i) => {
          const end = t[`--t${n}`] + 1 / t["--r"];
          assert.equal(t[`--g${n}`], i);
          if (column[i + 1]) assert.ok(column[i + 1][`--t${n}`] >= end - 0.001);
          assert.ok(end + i / 25 <= wall[`--t${n}`] + wall[`--g${n}`] / 25 + 0.001);
        });
      }
    }
  }
});

test("the higher columns fill first; an empty wall has no height", () => {
  assert.deepEqual(layout(ratios, true).tiles.slice(0, 4).map((t) => t["--c4"]), [0, 2, 1, 3]);
  assert.equal(layout([], true).wall["--t2"], 0);
});
