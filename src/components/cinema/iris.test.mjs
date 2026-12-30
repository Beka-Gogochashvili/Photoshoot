import assert from "node:assert/strict";
import { test } from "node:test";
import { bladeShape, holeRadius, GLASS } from "./iris.ts";

test("the iris opens steadily, and its blades never let go of the rim", () => {
  let before = 0;
  for (let open = 0; open <= 1; open += 0.05) {
    const { x, y, rim, corner, turn } = bladeShape(open);
    const hole = holeRadius(open);
    assert.ok(hole > before && hole < GLASS, `hole ${hole} at ${open}`);
    assert.ok(Number.isFinite(rim) && turn >= 0);
    // The corner and the end at the rim both lie on the blade's own arc, and the corner just outside the hole.
    for (const [px, py] of [corner, [GLASS * Math.cos(rim), GLASS * Math.sin(rim)]]) assert.ok(Math.abs(Math.hypot(px - x, py - y) - 249) < 1e-6);
    assert.ok(Math.hypot(...corner) >= hole - 1e-6 && Math.hypot(...corner) < hole + 12);
    before = hole;
  }
});
