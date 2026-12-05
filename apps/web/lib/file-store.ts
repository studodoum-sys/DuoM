import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { eq } from "drizzle-orm";
import sharp from "sharp";
import { getDb } from "@/db/client";
import { files } from "@/db/schema";

// Stored files (icons and the generic-icon list). Production (DATABASE_URL set) runs serverless with no lasting disk,
// so they go to the `files` table; locally, to .data/icons as before.
export const LOCAL_DIR = join(/* turbopackIgnore: true */ process.cwd(), ".data", "icons");
const inDb = () => !!process.env.DATABASE_URL;

// Names are ours (content hashes, fixed names), never user input.
export async function putFile(name: string, body: Uint8Array, contentType: string) {
  if (!inDb()) {
    await mkdir(LOCAL_DIR, { recursive: true });
    return writeFile(join(LOCAL_DIR, name), body);
  }
  const db = await getDb();
  await db.insert(files).values({ name, type: contentType, body }).onConflictDoUpdate({ target: files.name, set: { type: contentType, body } });
}

export async function getFile(name: string): Promise<Uint8Array<ArrayBuffer> | null> {
  if (!inDb()) return readFile(join(LOCAL_DIR, name)).then((b) => new Uint8Array(b), () => null);
  const db = await getDb();
  const [row] = await db.select({ body: files.body }).from(files).where(eq(files.name, name));
  return row ? new Uint8Array(row.body) : null;
}

// Icons are shown at 64px at most: anything larger is scaled to fit 128px (sharp on high-DPI screens), same format.
// That took the stored icons from 370 MB to 90 MB. GIF and ICO stay as they are (small, and sharp can't write ICO).
export async function shrinkIcon(body: Uint8Array, type: string): Promise<Uint8Array> {
  if (type !== "png" && type !== "jpg" && type !== "webp") return body;
  try {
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
