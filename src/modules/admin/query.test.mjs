import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";
import { ObjectId } from "mongodb";

// query.ts imports "./collections" the way the app's bundler wants it; Node needs the extension.
registerHooks({ resolve: (path, context, next) => next(path === "./collections" ? "./collections.ts" : path, context) });
const { buildFilter, parseForm, parseListQuery, typedValues } = await import("./query.ts");

const ID = "64b7f0c2a1b2c3d4e5f60718";
const filter = (name, params) => buildFilter(name, parseListQuery(name, params));
const form = (values) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.append(key, value);
  return data;
};

test("keeps only known, valid parameters", () => {
  assert.deepEqual(parseListQuery("user", {}), { filters: {}, sort: "id", dir: "desc", page: 1 });
  assert.deepEqual(
    parseListQuery("user", { name: [" Nino ", "x"], role: "owner", emailVerified: "yes", password: "x", $where: "1", createdAt_from: "2026-02-30", createdAt_to: "2026-02-28", sort: "name", dir: "asc", page: "3" }),
    { filters: { name: "Nino", createdAt_to: "2026-02-28" }, sort: "name", dir: "asc", page: 3 },
  );
  for (const page of ["0", "-1", "1.5", "1e3", "NaN"]) assert.equal(parseListQuery("user", { page }).page, 1);
  for (const sort of ["title", "password", "__proto__"]) assert.equal(parseListQuery("spaces", { sort }).sort, "id");
  assert.equal(parseListQuery("user", { name: "a".repeat(5000) }).filters.name.length, 200);
  assert.deepEqual(parseListQuery("spaces", { hourlyRate_from: "Infinity", hourlyRate_to: "50" }).filters, { hourlyRate_to: "50" });
});

test("text filters are literal, not patterns", () => {
  assert.deepEqual(filter("user", {}), {});
  const [{ name }] = filter("user", { name: "a.*(b)" }).$and;
  assert.equal(name.$options, "i");
  assert.ok(new RegExp(name.$regex, "i").test("xA.*(B)x"));
  assert.ok(!new RegExp(name.$regex, "i").test("a123b"));
  assert.deepEqual(filter("spaces", { title: "loft" }).$and[0].$or.map((c) => Object.keys(c)[0]), ["title.en", "title.ka"]);
});

test("ids, booleans, tags and numbers", () => {
  assert.deepEqual(filter("session", { userId: ID }), { $and: [{ userId: new ObjectId(ID) }] });
  assert.deepEqual(filter("session", { userId: "nope" }), { $and: [{ _id: { $in: [] } }] });
  assert.deepEqual(filter("user", { emailVerified: "false" }), { $and: [{ emailVerified: { $ne: true } }] });
  assert.deepEqual(filter("user", { emailVerified: "true" }), { $and: [{ emailVerified: true }] });
  assert.deepEqual(filter("spaces", { styles: "loft, minimal,," }), { $and: [{ styles: { $all: ["loft", "minimal"] } }] });
  assert.deepEqual(filter("spaces", { styles: " , " }), {});
  assert.deepEqual(filter("spaces", { capacity_from: "2", capacity_to: "8" }), { $and: [{ capacity: { $gte: 2 } }, { capacity: { $lte: 8 } }] });
});

test("date filters cover whole Tbilisi days", () => {
  assert.deepEqual(filter("user", { createdAt_from: "2026-03-01", createdAt_to: "2026-03-01" }), {
    $and: [{ createdAt: { $gte: new Date("2026-02-28T20:00:00Z") } }, { createdAt: { $lt: new Date("2026-03-01T20:00:00Z") } }],
  });
});

const user = { name: " Nino ", email: "Nino@Example.com", role: "guest" };

test("user form", () => {
  assert.deepEqual(parseForm("user", "create", form(user)), { set: { name: "Nino", email: "nino@example.com", role: "guest", emailVerified: false }, unset: ["image", "password"] });
  assert.deepEqual(parseForm("user", "create", form({ ...user, name: "  " })), { error: "required", field: "name" });
  assert.deepEqual(parseForm("user", "create", form({ ...user, password: "short" })), { error: "weak", field: "password" });
  assert.equal(parseForm("user", "create", form({ ...user, password: " spaces kept " })).set.password, " spaces kept ");
  assert.equal(parseForm("user", "edit", form({ ...user, password: "long enough" })).set.password, undefined);
  for (const [field, value] of [["email", "a@b"], ["role", "root"], ["emailVerified", "maybe"], ["image", "javascript:alert(1)"], ["image", "//evil.com/a.png"], ["name", "a".repeat(5000)]]) {
    assert.deepEqual(parseForm("user", "create", form({ ...user, [field]: value })), { error: "invalid", field });
  }
  assert.deepEqual(typedValues("user", "create", form({ ...user, password: "long enough", other: "x" })), user);
});

test("operators and unknown fields never reach the document", () => {
  const { set } = parseForm("user", "edit", form({ ...user, $set: "x", "role[$ne]": "x", _id: ID, createdAt: "2026-01-01T00:00", name: '{"$ne":null}' }));
  assert.deepEqual(Object.keys(set).sort(), ["email", "emailVerified", "name", "role"]);
  assert.equal(set.name, '{"$ne":null}'); // plain text
  assert.deepEqual(parseForm("user", "edit", form({ ...user, name: new Blob(["x"]) })), { error: "invalid", field: "name" });
});

test("dates are Tbilisi time", () => {
  const session = (expiresAt) => parseForm("session", "create", form({ userId: ID, expiresAt }));
  assert.deepEqual(session("2026-03-01T02:30").set, { userId: new ObjectId(ID), expiresAt: new Date("2026-02-28T22:30:00Z") });
  for (const bad of ["2026-02-30T10:00", "2026-03-01T24:00", "2026-03-01", "tomorrow"]) assert.deepEqual(session(bad), { error: "invalid", field: "expiresAt" });
  assert.deepEqual(parseForm("session", "create", form({ userId: "nope", expiresAt: "2026-03-01T02:30" })), { error: "invalid", field: "userId" });
});

const both = JSON.stringify({ en: "Loft", ka: "ლოფტი" });
const photo = { url: "/images/a.webp", alt: { en: "", ka: "" }, width: 800 };
const space = { slug: "old-loft", title: both, summary: both, description: both, type: "studio", district: "vera", photos: JSON.stringify([photo]) };

test("space form", () => {
  const { set, unset } = parseForm("spaces", "edit", form({ ...space, hourlyRate: "99.5", styles: "loft, loft", approxLocation: '{"lat":41.7,"lng":44.8}' }));
  assert.deepEqual(set.title, { en: "Loft", ka: "ლოფტი" });
  assert.deepEqual(set.photos, [photo]);
  assert.equal(set.hourlyRate, 99.5);
  assert.deepEqual([set.styles, set.amenities], [["loft"], []]);
  assert.ok(unset.includes("packages") && unset.includes("capacity"));
});

test("refuses values that would break the public pages", () => {
  const photos = (change) => JSON.stringify([{ ...photo, ...change }]);
  const bad = [
    ["slug", "Old Loft"], ["slug", "../x"], ["slug", "a--b"],
    ["hourlyRate", "NaN"], ["hourlyRate", "Infinity"], ["hourlyRate", "-1"], ["hourlyRate", "1e9"],
    ["title", "not json"], ["title", "null"], ["title", '"text"'], ["title", '{"en":"Loft"}'], ["title", '{"en":"Loft","ka":1}'], ["title", '{"$ne":null}'],
    ["title", '{"en":"a","ka":"b","$where":"1"}'], ["title", '{"en":"a","ka":"b","__proto__":{"x":1}}'],
    ["photos", "[]"], ["photos", "{}"], ["photos", "[null]"], ["photos", photos({ alt: "text" })], ["photos", photos({ width: 0 })],
    ["photos", photos({ url: "https://a.com/a.png" })], ["photos", photos({ url: "/images/a.webp?v=2" })], ["minHours", "0"], ["capacity", "2.5"],
    ["photos", photos({ url: "http://a.com/a.png" })], ["photos", photos({ url: "javascript:alert(1)" })], ["photos", photos({ url: "//a.com/a.png" })],
    ["photos", photos({ credit: { title: "a", author: "b", license: "c", licenseUrl: "javascript:alert(1)", sourcePage: "https://a.com" } })],
    ["packages", '[{"id":"a"}]'], ["houseRules", '["No smoking"]'], ["approxLocation", '{"lat":141,"lng":44}'], ["approxLocation", '{"lat":1e999,"lng":44}'],
    ["photos", `"${"a".repeat(200_000)}"`],
  ];
  for (const [field, value] of bad) assert.deepEqual(parseForm("spaces", "create", form({ ...space, [field]: value })), { error: "invalid", field }, `${field}: ${value.slice(0, 80)}`);
});
