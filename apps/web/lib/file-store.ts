import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { AwsClient } from "aws4fetch";
import { eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { files, items } from "@/db/schema";

// Stored files (icons and the generic-icon list). With R2_* set they go to Cloudflare R2, so showing an icon never wakes
// the database; production without R2 (DATABASE_URL set) uses the `files` table; locally, .data/icons.
export const LOCAL_DIR = join(/* turbopackIgnore: true */ process.cwd(), ".data", "icons");
const inDb = () => !!process.env.DATABASE_URL;

const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET } = process.env;
const r2 = R2_ACCOUNT_ID && R2_ACCESS_KEY_ID && R2_SECRET_ACCESS_KEY && R2_BUCKET
  ? new AwsClient({ accessKeyId: R2_ACCESS_KEY_ID, secretAccessKey: R2_SECRET_ACCESS_KEY, service: "s3", region: "auto" })
  : null;
export const hasR2 = !!r2;
const r2Url = (name: string) => `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com/${R2_BUCKET}/${encodeURIComponent(name)}`;

async function r2Put(name: string, body: Uint8Array, contentType: string) {
  const res = await r2!.fetch(r2Url(name), {
    method: "PUT",
    body: body as BodyInit,
    // Inside Next on Vercel the body went out without a length and R2 answered 411 Length Required.
    headers: { "content-type": contentType, "content-length": String(body.byteLength) },
  });
  if (!res.ok) throw new Error(`R2 put ${name}: ${res.status}`);
}

// null: not there.
export async function r2Get(name: string) {
  const res = await r2!.fetch(r2Url(name), { cache: "no-store", signal: AbortSignal.timeout(5000) });
  if (res.ok) return new Uint8Array(await res.arrayBuffer());
  if (res.status !== 404) throw new Error(`R2 get ${name}: ${res.status}`);
  return null;
}

async function dbGet(name: string) {
  const db = await getDb();
  const [row] = await db.select({ body: files.body, type: files.type }).from(files).where(eq(files.name, name));
  return row;
}

// Names are ours (content hashes, fixed names), never user input.
export async function putFile(name: string, body: Uint8Array, contentType: string) {
  if (r2) return r2Put(name, body, contentType);
  if (!inDb()) {
    await mkdir(LOCAL_DIR, { recursive: true });
    return writeFile(join(LOCAL_DIR, name), body);
  }
  const db = await getDb();
  await db.insert(files).values({ name, type: contentType, body }).onConflictDoUpdate({ target: files.name, set: { type: contentType, body } });
}

export async function deleteFile(name: string) {
  if (r2) {
    const res = await r2.fetch(r2Url(name), { method: "DELETE", signal: AbortSignal.timeout(5000) });
    if (!res.ok && res.status !== 404) throw new Error(`R2 delete ${name}: ${res.status}`);
  }
  // Also with R2: getFile would copy an old database row back.
  if (inDb()) await (await getDb()).delete(files).where(eq(files.name, name));
  else await rm(join(LOCAL_DIR, name), { force: true });
}

// A picture a maker uploaded goes once no item shows it (the privacy policy says so). Call it after the items changed, with
// what they had. Files are named by their content, so another item may show the same one: then it stays.
export async function dropUploads(had: { icon: string | null; iconSource: string | null }[]) {
  const db = await getDb();
  for (const { icon, iconSource } of had)
    if (icon && iconSource === "upload" && !(await db.$count(items, eq(items.icon, icon)))) await deleteFile(icon.replace("/icons/", "")).catch((e) => console.error("upload not deleted", String(e)));
}

// R2 only: elsewhere files are read again rather than looked up.
export async function hasFile(name: string) {
  if (!r2) return false;
  const res = await r2.fetch(r2Url(name), { method: "HEAD", signal: AbortSignal.timeout(5000) });
  if (!res.ok && res.status !== 404) throw new Error(`R2 head ${name}: ${res.status}`);
  return res.ok;
}

export async function getFile(name: string): Promise<Uint8Array<ArrayBuffer> | null> {
  if (r2) {
    const stored = await r2Get(name);
    if (stored) return stored;
    // Not in R2 yet: a file stored in the database before R2 was set up. Copy it over, so it is read from R2 next time.
    const row = inDb() ? await dbGet(name) : undefined;
    if (!row) return null;
    const body = new Uint8Array(row.body);
    await r2Put(name, body, row.type).catch(() => {});
    return body;
  }
  if (!inDb()) return readFile(join(LOCAL_DIR, name)).then((b) => new Uint8Array(b), () => null);
  const row = await dbGet(name);
  return row ? new Uint8Array(row.body) : null;
}

// Icons are shown at 64px at most: anything larger is scaled to fit 128px (sharp on high-DPI screens), same format.
// That took the stored icons from 370 MB to 90 MB. GIF and ICO stay as they are (small, and sharp can't write ICO).
export async function shrinkIcon(body: Uint8Array, type: string): Promise<Uint8Array> {
  if (type !== "png" && type !== "jpg" && type !== "webp") return body;
  try {
    const { default: sharp } = await import("sharp"); // only here: every page that reads a file loads this module
    const img = sharp(Buffer.from(body), { limitInputPixels: 4096 * 4096 });
    const { width = 0, height = 0 } = await img.metadata();
    if (width <= 128 && height <= 128) return body;
    const r = img.resize(128, 128, { fit: "inside" });
    const out = await (type === "png" ? r.png({ compressionLevel: 9, palette: true }) : type === "jpg" ? r.jpeg({ quality: 82 }) : r.webp({ quality: 82 })).toBuffer();
    return out.length < body.length ? new Uint8Array(out) : body;
  } catch {
    return body;
  }
}
