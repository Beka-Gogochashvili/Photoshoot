import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanQuery, matchesWords } from "./keyword.ts";

const palau = ["Palau de la Música Catalana", "Barcelona, Spain", "Historic building", "ისტორიული შენობა"];

test("every word must match, in any order, language and accent", () => {
  for (const q of ["palau", "MUSICA palau", "spain historic", "ისტორიული barcelona"]) assert.ok(matchesWords(q, palau), q);
  for (const q of ["paris", "palau paris"]) assert.ok(!matchesWords(q, palau), q);
});

test("the address value is trimmed, limited, and never empty", () => {
  assert.equal(cleanQuery("  old   town "), "old town");
  assert.equal(cleanQuery("   "), undefined);
  assert.equal(cleanQuery(undefined), undefined);
  assert.equal(cleanQuery("a".repeat(200)).length, 80);
});
