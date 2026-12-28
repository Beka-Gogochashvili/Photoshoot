import "server-only";
import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;
if (!uri) throw new Error("MONGODB_URI is not set. Add it to .env.local (and to the Vercel project).");

// After a failed first connection the driver keeps its closed topology, and every later query fails until a restart.
// Dropping it makes the next query connect again. `topology` is internal to the driver: db.test.mjs guards this on upgrades.
function connectable(client: MongoClient) {
  return client.on("topologyClosed", () => {
    (client as unknown as { topology?: unknown }).topology = undefined;
  });
}

// One client per server process: dev hot reloads reuse it instead of opening a new pool each time.
const store = globalThis as typeof globalThis & { mongo?: MongoClient };
export const mongo = (store.mongo ??= connectable(new MongoClient(uri)));
/** The database named in MONGODB_URI ("framespot"). */
export const db = mongo.db();
