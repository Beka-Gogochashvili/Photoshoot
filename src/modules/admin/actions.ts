"use server";
import { ObjectId, type Document } from "mongodb";
import { refresh, updateTag } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth, getAdmin } from "@/lib/auth";
import { destroyImage, uploadImage, uploadsEnabled } from "@/lib/cloudinary";
import { db } from "@/lib/db";
import { isPhoto, tooLarge } from "@/lib/image-file";
import { shootPhotos, shootTag } from "@/modules/photos/repository";
import { getSpaceBySlug } from "@/modules/spaces/repository";
import { fieldsOf, isCollection, type AdminError, type CollectionName, type SaveState } from "./collections";
import { parseForm, toId, typedValues } from "./query";

type Failure = { error: AdminError; field?: string };
type Saved = ObjectId | Failure;
type Change = { set: Document; unset: string[] };

const FAILED: Failure = { error: "failed" };
/** The field whose value must be unique, per collection. */
const UNIQUE: Partial<Record<CollectionName, string>> = { user: "email", account: "userId", spaces: "slug" };
const taken = (name: CollectionName): Failure => ({ error: "exists", field: UNIQUE[name] });

/** Only the stack: a database error object can also hold the values that were being written. */
const report = (what: string, error: unknown) => console.error(what, error instanceof Error ? error.stack : "unknown error");

const userExists = async (_id: ObjectId | null) => Boolean(_id && (await db.collection("user").findOne({ _id }, { projection: { _id: 1 } })));
const isTaken = async (name: "user" | "spaces", value: string, except?: ObjectId) =>
  Boolean(await db.collection(name).findOne({ [UNIQUE[name]!]: value, ...(except && { _id: { $ne: except } }) }, { projection: { _id: 1 } }));

async function update(name: CollectionName, _id: ObjectId, { set, unset }: Change): Promise<Saved> {
  const stamp = fieldsOf(name).some((f) => f.name === "updatedAt") && { updatedAt: new Date() };
  const { matchedCount } = await db.collection(name).updateOne(
    { _id },
    { $set: { ...set, ...stamp }, ...(unset.length > 0 && { $unset: Object.fromEntries(unset.map((key) => [key, ""])) }) },
  );
  return matchedCount ? _id : FAILED;
}

/** Users, sessions and accounts are made by Better Auth's own adapter, so they match the ones sign-up makes. auth.api.signUpEmail would sign the admin in as the new user. */
async function createUser({ password, ...user }: Document): Promise<Saved> {
  if (await isTaken("user", user.email)) return taken("user");
  const { internalAdapter, password: passwords } = await auth.$context;
  const hash = password && (await passwords.hash(password));
  const { id } = await internalAdapter.createUser(user as { name: string; email: string }, { method: "email-password" });
  const _id = new ObjectId(id);
  if (hash) {
    try {
      await internalAdapter.linkAccount({ userId: id, providerId: "credential", accountId: id, password: hash });
    } catch (error) {
      await db.collection("user").deleteOne({ _id }); // a retry would find the email taken
      throw error;
    }
  }
  return _id;
}

async function createSession({ userId, expiresAt }: Document): Promise<Saved> {
  if (!(await userExists(userId))) return { error: "noUser", field: "userId" };
  const { internalAdapter } = await auth.$context;
  const session = await internalAdapter.createSession(userId.toHexString(), false, { expiresAt }, true); // makes the token itself
  return new ObjectId(session.id);
}

async function createAccount({ userId, password }: Document): Promise<Saved> {
  if (!(await userExists(userId))) return { error: "noUser", field: "userId" };
  const id = userId.toHexString();
  const { internalAdapter, password: passwords } = await auth.$context;
  if (await db.collection("account").findOne({ userId, providerId: "credential" }, { projection: { _id: 1 } })) return taken("account");
  const account = await internalAdapter.linkAccount({ userId: id, providerId: "credential", accountId: id, password: await passwords.hash(password) });
  return new ObjectId(account.id);
}

async function createPhoto({ slug, userId: owner }: Document, form: FormData): Promise<Saved> {
  if (!(await getSpaceBySlug(slug))) return { error: "noSpace", field: "slug" };
  const user = toId(owner);
  if (!user || !(await userExists(user))) return { error: "noUser", field: "userId" };
  const file = form.get("image");
  if (!(file instanceof Blob) || !file.size) return { error: "required", field: "image" };
  if (tooLarge(file)) return { error: "size", field: "image" };
  if (!(await isPhoto(file))) return { error: "type", field: "image" };
  if (!uploadsEnabled) return FAILED;
  const _id = new ObjectId();
  const userId = user.toHexString();
  const publicId = `framespot/shoots/${userId}/${_id.toHexString()}`;
  const version = await uploadImage(file, publicId, { overwrite: false, size: 2560 });
  try {
    await shootPhotos().insertOne({ _id, userId, slug, publicId, version, status: "pending", createdAt: new Date() });
  } catch (error) {
    await destroyImage(publicId); // don't keep an image nobody can see or delete
    throw error;
  }
  return _id;
}

async function create(name: CollectionName, set: Document, form: FormData): Promise<Saved> {
  if (name === "user") return createUser(set);
  if (name === "session") return createSession(set);
  if (name === "account") return createAccount(set);
  if (name === "shootPhotos") return createPhoto(set, form);
  const _id = new ObjectId();
  if (name === "verification") {
    const now = new Date();
    await db.collection(name).insertOne({ _id, ...set, createdAt: now, updatedAt: now });
    return _id;
  }
  // shortcut: slugs have no unique index, so two saves at the same moment could both pass; add one when several admins edit listings.
  if (await isTaken("spaces", set.slug)) return taken("spaces");
  await db.collection(name).insertOne({ _id, id: _id.toHexString(), ...set });
  updateTag("spaces");
  return _id;
}

async function editAccount(_id: ObjectId, password: string): Promise<Saved> {
  const account = await db.collection("account").findOne({ _id }, { projection: { userId: 1, providerId: 1 } });
  if (!account) return FAILED;
  if (account.providerId !== "credential") return { error: "readOnly" };
  const current = await auth.api.getSession({ headers: await headers(), query: { disableCookieCache: true } });
  if (!current) return FAILED;
  const saved = await update("account", _id, { set: { password: await (await auth.$context).password.hash(password) }, unset: [] });
  // Whoever knew the old password is signed out; the admin at work here is not.
  await db.collection("session").deleteMany({ userId: account.userId, _id: { $ne: new ObjectId(current.session.id) } });
  return saved;
}

async function editPhoto(_id: ObjectId, { slug, status }: Document): Promise<Saved> {
  const photo = await shootPhotos().findOne({ _id });
  if (!photo) return FAILED;
  if (photo.status === "rejected") return { error: "readOnly" }; // its image is gone
  if (slug !== photo.slug && !(await getSpaceBySlug(slug))) return { error: "noSpace", field: "slug" }; // a photo of a deleted space can still be rejected
  if (status === "rejected") await destroyImage(photo.publicId);
  // The status again: a photo rejected a moment ago must not become public without its image.
  const { matchedCount } = await shootPhotos().updateOne({ _id, status: { $ne: "rejected" } }, { $set: { slug, status } });
  updateTag(shootTag(photo.slug));
  updateTag(shootTag(slug));
  return matchedCount ? _id : { error: "readOnly" };
}

async function edit(name: CollectionName, _id: ObjectId, change: Change, adminId: string): Promise<Saved> {
  const { set } = change;
  if (name === "account") return editAccount(_id, set.password);
  if (name === "shootPhotos") return editPhoto(_id, set);
  if (name === "user" && _id.toHexString() === adminId && set.role !== "admin") return { error: "self", field: "role" };
  if (name === "user" && (await isTaken(name, set.email, _id))) return taken(name);
  if (name === "spaces" && (await isTaken(name, set.slug, _id))) return taken(name); // shortcut: as in create, no unique index
  const before = name === "spaces" && (await db.collection(name).findOne({ _id }, { projection: { slug: 1 } }));
  const saved = await update(name, _id, change);
  if (name === "spaces") updateTag("spaces");
  if (before && before.slug !== set.slug) {
    await shootPhotos().updateMany({ slug: before.slug }, { $set: { slug: set.slug } }); // shared photos point at their space by slug
    updateTag(shootTag(before.slug));
    updateTag(shootTag(set.slug));
  }
  return saved;
}

export async function saveRow(name: string, id: string | null, _prev: SaveState, form: FormData): Promise<SaveState> {
  let values: Record<string, string> = {};
  let saved: ObjectId;
  try {
    const admin = await getAdmin();
    // typeof first: a list like ["user"] would pass as a key and slip past the rules for users below.
    if (!admin || typeof name !== "string" || !isCollection(name) || !(form instanceof FormData)) return { ...FAILED, values };
    const mode = id === null ? "create" : "edit";
    values = typedValues(name, mode, form);
    const parsed = parseForm(name, mode, form);
    if ("error" in parsed) return { ...parsed, values };
    const _id = toId(id);
    if (id !== null && !_id) return { ...FAILED, values };
    const result = _id ? await edit(name, _id, parsed, admin.id) : await create(name, parsed.set, form);
    if ("error" in result) return { ...result, values };
    saved = result;
  } catch (error) {
    if ((error as { code?: unknown } | null)?.code === 11000 && isCollection(name) && UNIQUE[name]) return { ...taken(name), values }; // someone else was faster
    report("admin save failed", error);
    return { ...FAILED, values };
  }
  redirect(`/admin/${name}/${saved.toHexString()}?saved=1`);
}

async function removePhoto(photo: { _id: ObjectId; publicId: string; slug: string }) {
  await destroyImage(photo.publicId);
  await shootPhotos().deleteOne({ _id: photo._id });
  updateTag(shootTag(photo.slug));
}

/** The person and all that is theirs. Sessions go first and the user last: if a step fails, deleting again finishes the job. */
async function removeUser(_id: ObjectId) {
  const userId = _id.toHexString();
  await db.collection("session").deleteMany({ userId: _id });
  await db.collection("account").deleteMany({ userId: _id });
  for (const photo of await shootPhotos().find({ userId }).toArray()) await removePhoto(photo);
  if (uploadsEnabled) await destroyImage(`framespot/avatars/${userId}`);
  await db.collection("user").deleteOne({ _id });
  // Again: someone signing in while their photos were being deleted got new ones, and a leftover account blocks a later Google sign-up.
  await db.collection("session").deleteMany({ userId: _id });
  await db.collection("account").deleteMany({ userId: _id });
}

/** `leave`: go to the table, because the page of the deleted document is gone. Otherwise the current page is refreshed. */
export async function deleteRow(name: string, id: string, leave = false): Promise<{ error: AdminError } | undefined> {
  try {
    const admin = await getAdmin();
    const _id = toId(id);
    if (!admin || typeof name !== "string" || !isCollection(name) || !_id) return FAILED;
    if (name === "user") {
      if (_id.toHexString() === admin.id) return { error: "self" };
      await removeUser(_id);
    } else if (name === "shootPhotos") {
      const photo = await shootPhotos().findOne({ _id });
      if (photo) await removePhoto(photo);
    } else {
      await db.collection(name).deleteOne({ _id });
      if (name === "spaces") updateTag("spaces");
    }
    if (!leave) refresh();
  } catch (error) {
    report("admin delete failed", error);
    return FAILED;
  }
  if (leave) redirect(`/admin/${name}`);
}
