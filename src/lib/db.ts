import "server-only";
import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;
if (!uri) throw new Error("MONGODB_URI is not set. Add it to .env.local (and to the Vercel project).");

// One client per server process: dev hot reloads reuse it instead of opening a new pool each time.
const store = globalThis as typeof globalThis & { mongo?: MongoClient };
export const mongo = (store.mongo ??= new MongoClient(uri));
/** The database named in MONGODB_URI ("framespot"). */
export const db = mongo.db();
