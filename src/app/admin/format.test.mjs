import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { COLLECTIONS } from "../../modules/admin/collections.ts";
import { browserName, localized, localText, money, readOnlyReason, tableHref, toLocalInput } from "./format.ts";

test("dates are in Tbilisi time", () => {
  assert.equal(toLocalInput("2026-12-31T21:30:00.000Z"), "2027-01-01T01:30");
});

test("money is whole tetri, and unknown is not zero", () => {
  assert.deepEqual([0, 5, 100, 123450, 123405, -50, null].map(money), ["₾0", "₾0.05", "₾1", "₾1,234.50", "₾1,234.05", "−₾0.50", "—"]);
});

test("localized text survives broken documents", () => {
  assert.equal(localText('{"en":"Loft","ka":"ლოფტი"}', "ka"), "ლოფტი");
  assert.equal(localText('{"en":"Loft","ka":""}', "ka"), "Loft");
  for (const bad of ["{", "null", "5", '{"en":{}}']) assert.equal(localText(bad, "en"), bad);
});

test("only a plain pair of texts is edited as two fields", () => {
  assert.deepEqual(localized('{"en":"Loft","ka":""}'), { en: "Loft", ka: "" });
  for (const other of ["", "{", "null", "[]", '{"en":"Loft"}', '{"en":"a","ka":"b","ru":"c"}', '{"en":1,"ka":"b"}']) assert.equal(localized(other), null);
});

test("browsers are named, anything else is kept", () => {
  assert.equal(browserName("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36 Edg/140.0"), "Edge, Windows");
  assert.equal(browserName("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1"), "Safari, iOS");
  assert.equal(browserName("curl/8.0"), "curl/8.0");
});

test("links keep filters and sort", () => {
  assert.equal(tableHref("user", { filters: { name: "a&b" }, sort: "id", dir: "asc", page: 2 }), "/admin/user?name=a%26b&sort=id&dir=asc&page=2");
  assert.equal(tableHref("user", {}), "/admin/user");
  assert.equal(tableHref("user", { sort: "id" }, "abc"), "/admin/user?sort=id&open=abc");
});

test("Google accounts and rejected photos are read-only", () => {
  assert.equal(readOnlyReason("account", { id: "1", providerId: "google" }), "account");
  assert.equal(readOnlyReason("account", { id: "1", providerId: "credential" }), undefined);
  assert.equal(readOnlyReason("shootPhotos", { id: "1", status: "rejected" }), "shootPhotos"); // from before rejections kept the image
  assert.equal(readOnlyReason("shootPhotos", { id: "1", status: "rejected", decidedAt: "2026-12-29T00:00:00.000Z" }), undefined);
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
