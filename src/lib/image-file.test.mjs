import assert from "node:assert/strict";
import { test } from "node:test";
import { isPhoto, tooLarge } from "./image-file.ts";

const file = (...parts) => new Blob(parts.map((p) => (typeof p === "string" ? p : new Uint8Array(p))));

test("accepts the four photo formats", async () => {
  assert.equal(await isPhoto(file([0xff, 0xd8, 0xff, 0xe0], "rest of the file")), true);
  assert.equal(await isPhoto(file([0x89], "PNG\r\n", [0x1a], "\nrest")), true);
  assert.equal(await isPhoto(file("RIFF", [1, 2, 3, 4], "WEBPVP8 ")), true);
  assert.equal(await isPhoto(file([0, 0, 0, 24], "ftypheic", [0, 0])), true);
});

test("refuses scripts and other files, whatever type they claim", async () => {
  assert.equal(await isPhoto(new Blob(["<script>alert(1)</script>"], { type: "image/jpeg" })), false);
  assert.equal(await isPhoto(file('<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"/>')), false);
  assert.equal(await isPhoto(file("GIF89a rest of the file")), false);
  assert.equal(await isPhoto(file("RIFF", [1, 2, 3, 4], "WAVEfmt ")), false);
  assert.equal(await isPhoto(file([0, 0, 0, 24], "ftypmp42")), false);
  assert.equal(await isPhoto(file("")), false);
});

test("allows exactly 2 MB and nothing over it", () => {
  assert.equal(tooLarge(new Blob([new Uint8Array(2 * 1024 * 1024)])), false);
  assert.equal(tooLarge(new Blob([new Uint8Array(2 * 1024 * 1024 + 1)])), true);
});
