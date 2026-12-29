/**
 * The MongoDB indexes the admin panel's queries need (src/modules/admin, src/modules/photos). Not needed while a collection has a few
 * thousand documents; create them before it grows beyond that.
 *
 *   node scripts/admin-indexes.mjs                                   prints the plan and connects to nothing
 *   node --env-file=.env.local scripts/admin-indexes.mjs --apply     creates the missing ones in the database of MONGODB_URI
 *
 * Creating an index that is already there does nothing, and nothing is ever dropped. A collection that doesn't exist is skipped:
 * creating an index would create the collection too, and the panel takes an existing `bookings`, `payments` or `disputes` for a
 * connected feature. Run it again once those exist.
 *
 * Text searches ("contains") can't use these; they need MongoDB Atlas Search once a collection has many thousands of documents.
 */
const PLAN = [
  // [collection, keys, what reads it, options]
  ["bookings", { createdAt: -1, _id: -1 }, "bookings page, reports and activity by date"],
  ["bookings", { start: -1, _id: -1 }, "bookings page sorted by shoot date"],
  ["bookings", { status: 1, createdAt: -1, _id: -1 }, "bookings page by status"],
  ["bookings", { hostId: 1, createdAt: -1, _id: -1 }, "bookings and lifetime figures of a partner; may this partner be deleted"],
  ["bookings", { spaceId: 1, createdAt: -1, _id: -1 }, "bookings and lifetime figures of a space; may this space be deleted"],
  ["bookings", { guestId: 1, createdAt: -1, _id: -1 }, "bookings of a user"],

  ["payments", { bookingId: 1 }, "payments of the bookings on a page"],
  ["payments", { paidAt: 1 }, "figures of a period: received (paymentsIn asks for these three dates with $or, so each needs its own)"],
  ["payments", { createdAt: 1 }, "figures of a period: made"],
  ["payments", { "refunds.at": 1 }, "figures of a period: refunded"],
  ["payments", { status: 1, bookingId: 1 }, "bookings by payment status, and how many bookings are paid"],
  ["payments", { "payout.status": 1, "payout.transferredAt": 1 }, "what hosts are owed, and what was transferred in a period"],

  ["disputes", { createdAt: -1, _id: -1 }, "disputes page and activity"],
  ["disputes", { status: 1, createdAt: -1, _id: -1 }, "disputes by status, and how many there are"],
  ["disputes", { bookingId: 1, createdAt: -1 }, "disputes about a booking"],

  ["hostProfiles", { name: 1 }, "list of partners to choose from"],
  ["hostProfiles", { status: 1, _id: -1 }, "partners by status"],
  ["hostProfiles", { email: 1 }, "is this email taken"],
  ["hostProfiles", { userId: 1 }, "partner behind a login"],
  ["hostProfiles", { createdAt: -1, _id: -1 }, "activity"],

  ["spaces", { slug: 1 }, "public listing page, photo review, and no two spaces with one address", { unique: true }],
  ["spaces", { hostId: 1, _id: -1 }, "spaces of a partner"],
  ["spaces", { status: 1, _id: -1 }, "spaces by status, and how many wait for review"],

  ["shootPhotos", { status: 1, _id: 1 }, "photo review and the number in the menu"],
  ["shootPhotos", { slug: 1, status: 1, _id: -1 }, "public photos of a space, and photo review by space"],
  ["shootPhotos", { userId: 1, _id: -1 }, "photos of a user, and the limit per user"],
  ["shootPhotos", { createdAt: -1, _id: -1 }, "activity"],

  ["auditLogs", { at: -1, _id: -1 }, "activity"],
  ["auditLogs", { target: 1, at: -1, _id: -1 }, "activity of one kind"],
  ["auditLogs", { action: 1, target: 1, targetId: 1 }, "what admins added themselves, so activity shows it once"],

  ["user", { email: 1 }, "sign-in, and no two users with one email", { unique: true }],
  ["user", { createdAt: -1, _id: -1 }, "users by date, and activity"],
  ["user", { role: 1 }, "how many users have each role"],

  ["session", { token: 1 }, "Better Auth looks up the session on every page of the panel"],
  ["session", { userId: 1, expiresAt: 1 }, "sessions of a user, and signing them out"],

  ["account", { userId: 1, providerId: 1 }, "sign-in methods of a user"],

  ["verification", { identifier: 1 }, "Better Auth looks up a code"],
];

const show = ([collection, keys, why, options]) => `${collection.padEnd(13)} ${JSON.stringify(keys)}${options?.unique ? " unique" : ""}\n${" ".repeat(14)}${why}`;

if (!process.argv.includes("--apply")) {
  console.log(`${PLAN.map(show).join("\n")}\n\n${PLAN.length} indexes. Nothing was changed. Add --apply to create them.`);
} else {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set. Run with: node --env-file=.env.local scripts/admin-indexes.mjs --apply");
  const { MongoClient } = await import("mongodb");
  const client = new MongoClient(uri);
  try {
    const db = client.db();
    console.log(`Database: ${db.databaseName}`);
    const existing = new Set((await db.listCollections({}, { nameOnly: true }).toArray()).map((c) => c.name));
    for (const [collection, keys, , options] of PLAN) {
      const name = `${collection} ${JSON.stringify(keys)}`;
      if (!existing.has(collection)) { console.log(`skipped  ${name}: the collection doesn't exist yet`); continue; }
      try {
        await db.collection(collection).createIndex(keys, options);
        console.log(`ready    ${name}`);
      } catch (error) {
        // Most likely a unique index over values that are there twice. Only the code: the message can hold an email.
        console.error(`FAILED   ${name}: ${error?.codeName ?? error?.name ?? "unknown error"}`);
        process.exitCode = 1;
      }
    }
  } finally {
    await client.close();
  }
}
