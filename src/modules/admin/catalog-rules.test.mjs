import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";

// The app's bundler finds these without an extension; Node needs it.
registerHooks({ resolve: (path, context, next) => next(["./collections", "./partner-fields", "./query", "./records"].includes(path) ? `${path}.ts` : path, context) });
const { missingForPublic, parsePartner } = await import("./catalog-rules.ts");

const text = { en: "Hall", ka: "დარბაზი" };
const space = { title: text, slug: "hall", type: "studio", district: "vera", summary: text, description: text, capacity: 4, hourlyRate: 80, photos: [{ url: "/a.jpg", alt: text }] };

test("a space can be public only with everything its page shows", () => {
  assert.deepEqual(missingForPublic(space), []);
  assert.deepEqual(missingForPublic({ ...space, title: { en: "Hall", ka: " " }, hourlyRate: 0, capacity: undefined, photos: [] }), ["title", "capacity", "hourlyRate", "photos"]);
  assert.deepEqual(missingForPublic({ ...space, photos: [{}] }), ["photos"]);
  assert.equal(missingForPublic({}).length, 9);
});

const parse = (values) => {
  const form = new FormData();
  for (const [key, value] of Object.entries({ name: "Loft", status: "active", email: "a@example.com", ...values })) form.append(key, value);
  return parsePartner(form);
};

test("a partner form is cleaned, and unknown fields are ignored", () => {
  const { values, errors } = parse({ name: " Loft ", email: " A@Example.com ", phone: "+995 555 12 34 56", taxId: "123456789", legalName: " ", commissionRate: "0.5", $set: "x" });
  assert.deepEqual(errors, {});
  assert.deepEqual(values, { name: "Loft", status: "active", email: "a@example.com", phone: "+995 555 12 34 56", taxId: "123456789" });
});

test("every wrong field is reported at once, and what was typed is kept", () => {
  const { errors, typed } = parse({ name: "", status: "owner", email: "x", phone: "call me", taxId: "12", businessType: "plc", userEmail: "y", notes: "n".repeat(2001) });
  assert.deepEqual(errors, { name: "required", status: "invalid", email: "invalid", phone: "invalid", taxId: "invalid", businessType: "invalid", userEmail: "invalid", notes: "invalid" });
  assert.equal(typed.phone, "call me");
  assert.equal(parse({ taxId: "12345678901" }).errors.taxId, undefined);
});
