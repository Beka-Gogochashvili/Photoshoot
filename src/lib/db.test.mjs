import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";

registerHooks({ resolve: (path, context, next) => (path === "server-only" ? { url: "data:text/javascript,", shortCircuit: true } : next(path, context)) });
// Nothing listens on port 1, so every connection attempt fails.
process.env.MONGODB_URI = "mongodb://127.0.0.1:1/test?serverSelectionTimeoutMS=200";
const { db } = await import("./db.ts");

test("a failed first connection is tried again by the next query", async () => {
  const query = () => db.collection("any").findOne();
  await assert.rejects(query, { name: "MongoServerSelectionError" });
  // MongoTopologyClosedError here means the client gave up for good.
  await assert.rejects(query, { name: "MongoServerSelectionError" });
});
