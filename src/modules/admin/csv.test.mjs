import assert from "node:assert/strict";
import { test } from "node:test";
import { toCsv } from "./csv.ts";

const line = (...cells) => toCsv([cells]).slice(1, -2);

test("starts with a byte order mark and ends every line with CRLF", () => {
  assert.equal(toCsv([["ა", "b"], [1, null]]), "\ufeffა,b\r\n1,\r\n");
});

test("quotes commas, quotes and line breaks", () => {
  assert.equal(line("a,b", 'say "hi"', "one\ntwo", "plain"), '"a,b","say ""hi""","one\ntwo",plain');
});

test("texts that look like formulas stay texts, also behind quotes", () => {
  for (const text of ["=1+1", "+995", "-2", "@SUM(A1)", "\tx"]) assert.equal(line(text), `'${text}`);
  assert.equal(line('=HYPERLINK("http://x","y")'), `"'=HYPERLINK(""http://x"",""y"")"`);
  assert.equal(line("\r=1"), `"'\r=1"`);
  assert.equal(line("a=1", "FS-1024"), "a=1,FS-1024");
});

test("our own numbers stay numbers, negative ones too", () => {
  assert.equal(line(-12.5, 0, 450.5), "-12.5,0,450.5");
});
