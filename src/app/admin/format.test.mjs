import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { COLLECTIONS } from "../../modules/admin/collections.ts";
import { localText, readOnlyReason, tableHref, toLocalInput } from "./format.ts";

test("dates are typed in Tbilisi time", () => {
  assert.equal(toLocalInput("2026-12-31T21:30:00.000Z"), "2027-01-01T01:30");
});

test("localized text survives broken documents", () => {
  assert.equal(localText('{"en":"Loft","ka":"ლოფტი"}', "ka"), "ლოფტი");
  assert.equal(localText('{"en":"Loft","ka":""}', "ka"), "Loft");
  for (const bad of ["{", "null", "5", '{"en":{}}']) assert.equal(localText(bad, "en"), bad);
});

test("links keep filters and sort", () => {
  assert.equal(tableHref("user", { filters: { name: "a&b" }, sort: "id", dir: "asc", page: 2 }), "/admin/user?name=a%26b&sort=id&dir=asc&page=2");
  assert.equal(tableHref("user", {}), "/admin/user");
});

test("Google accounts and rejected photos are read-only", () => {
  assert.equal(readOnlyReason("account", { id: "1", providerId: "google" }), "account");
  assert.equal(readOnlyReason("account", { id: "1", providerId: "credential" }), undefined);
  assert.equal(readOnlyReason("shootPhotos", { id: "1", status: "rejected" }), "shootPhotos");
});

test("every collection, field and option has a label in both languages", () => {
  for (const lang of ["en", "ka"]) {
    const { admin } = JSON.parse(readFileSync(new URL(`../../i18n/dictionaries/${lang}.json`, import.meta.url), "utf8"));
    for (const [name, { fields }] of Object.entries(COLLECTIONS)) {
      assert.ok(admin.collections[name] && admin.deleteConfirm[name], name);
      for (const f of fields) for (const key of [admin.fields[f.name], ...(f.options ?? []).map((o) => admin.values[o])]) assert.ok(key, `${lang} ${name}.${f.name}`);
    }
  }
});
