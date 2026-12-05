import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { and, desc, eq, inArray, isNotNull, isNull, like, lt, ne, or, sql } from "drizzle-orm";
import sharp from "sharp";
import type { Db } from "@/db/client";
import { items } from "@/db/schema";
import { type ImageType, usable } from "./image";
import { faviconCandidates, iconSources } from "./icon-sources";
import type { ServerJson } from "./install-config";
import { safeFetch } from "./safe-fetch";

// shortcut: icons live on local disk under .data/icons; move to Cloudflare R2 (plan §4) before deploying
export const ICON_DIR = join(process.cwd(), ".data", "icons");
const MONTH = 30 * 86_400_000;
// One image used by this many different makers is a template default (e.g. a framework's stock favicon), not an identity.
const GENERIC_OWNERS = 5;

export function storeIcon(body: Uint8Array, type: ImageType) {
  const hash = createHash("sha256").update(body).digest("hex");
  mkdirSync(ICON_DIR, { recursive: true });
  writeFileSync(join(ICON_DIR, `${hash}.${type}`), body);
  return { path: `/icons/${hash}.${type}`, hash };
}

// SVG is code (scripts, external references), so it is never stored or served: it is drawn once here, as a 128px PNG.
// librsvg (inside sharp) does not run scripts or fetch URLs from a buffer.
export async function svgToPng(svg: Uint8Array) {
  return new Uint8Array(
    await sharp(Buffer.from(svg), { density: 192, limitInputPixels: 4096 * 4096 })
      .resize(128, 128, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png()
      .toBuffer(),
  );
}

async function firstImage(urls: string[], generic: Set<string>) {
  for (const url of urls) {
    const res = await safeFetch(url, { accept: "image/*" });
    let type = res && usable(res.body);
    if (!res || !type) continue;
    let body = res.body;
    if (type === "svg") {
      const png = await svgToPng(body).catch(() => null);
      if (!png) continue;
      [body, type] = [png, "png"];
    }
    const hash = createHash("sha256").update(body).digest("hex");
    if (generic.has(hash)) continue;
    return { body, type };
  }
  return null;
}

// One-off for icons stored before SVGs were converted: draws each as PNG and points its items at the new file.
export async function convertStoredSvgs(db: Db) {
  const rows = await db.select({ name: items.name, icon: items.icon }).from(items).where(like(items.icon, "%.svg"));
  let converted = 0;
  for (const r of rows) {
    const file = join(ICON_DIR, r.icon!.split("/").pop()!);
    const png = await readFile(file).then((b) => svgToPng(b)).catch(() => null);
    const stored = png && storeIcon(png, "png");
    await db.update(items).set(stored ? { icon: stored.path, iconHash: stored.hash } : { icon: null, iconHash: null, iconCheckedAt: null }).where(eq(items.name, r.name));
    if (stored) converted++;
  }
  return { svgs: rows.length, converted };
}

// One known image URL (e.g. a GitHub organization avatar), checked and stored like the others.
export async function storeIconFrom(url: string) {
  const img = await firstImage([url], new Set());
  return img ? storeIcon(img.body, img.type) : null;
}

export async function resolveIcon(s: ServerJson, websiteUrl: string | null, generic: Set<string>) {
  const src = iconSources(s, websiteUrl);
  const reg = await firstImage(src.registry, generic);
  if (reg) return { ...storeIcon(reg.body, reg.type), source: "registry" };
  // Order: registry icon → GitHub avatar of a verified io.github account → the site's favicon → the declared
  // repo owner's GitHub avatar → initials tile.
  const avatar = (login: string) => firstImage([`https://github.com/${encodeURIComponent(login)}.png?size=128`], generic);
  const gh = src.githubLogin && (await avatar(src.githubLogin));
  if (gh) return { ...storeIcon(gh.body, gh.type), source: "github" };
  for (const site of src.sites) {
    const page = await safeFetch(site, { accept: "text/html", maxBytes: 1024 * 1024 });
    const html = page && /html/i.test(page.type) ? new TextDecoder().decode(page.body) : "";
    const fav = await firstImage(faviconCandidates(html, page?.url ?? site).slice(0, 4), generic);
    if (fav) return { ...storeIcon(fav.body, fav.type), source: "favicon" };
  }
  const owner = src.repoOwner && (await avatar(src.repoOwner));
  if (owner) return { ...storeIcon(owner.body, owner.type), source: "github" };
  return null;
}

async function genericHashes(db: Db) {
  const rows = await db
    .select({ hash: items.iconHash })
    .from(items)
    .where(and(isNotNull(items.iconHash), ne(items.iconSource, "upload")))
    .groupBy(items.iconHash)
    .having(sql`count(distinct ${items.ownerName}) >= ${GENERIC_OWNERS}`);
  // Remembered on disk too: once their items are cleared, the DB no longer shows those images as common, and
  // without this they were fetched again, became "newly common" again, and the job never finished.
  return new Set([...rows.map((r) => r.hash!), ...knownGeneric()]);
}

const GENERIC_FILE = join(ICON_DIR, "..", "generic-icons.json");
const knownGeneric = (): string[] => {
  try {
    return JSON.parse(readFileSync(GENERIC_FILE, "utf8"));
  } catch {
    return [];
  }
};
const rememberGeneric = (hashes: string[]) => {
  mkdirSync(ICON_DIR, { recursive: true });
  writeFileSync(GENERIC_FILE, JSON.stringify([...new Set([...knownGeneric(), ...hashes])]));
};

// Finds icons for up to `limit` listed items, most popular first. Call until remaining is 0.
// `retryMissing`: look again for every item that ended on the initials tile (after the lookup order changes).
export async function refreshIcons(db: Db, limit = 200, retryMissing = false) {
  if (retryMissing)
    await db.update(items).set({ iconCheckedAt: null }).where(and(eq(items.type, "mcp"), isNull(items.icon), or(isNull(items.iconSource), ne(items.iconSource, "upload"))));
  const due = and(
    eq(items.type, "mcp"), // other types get their icon on import
    eq(items.status, "active"),
    eq(items.listed, true),
    or(isNull(items.iconSource), ne(items.iconSource, "upload")),
    or(isNull(items.iconCheckedAt), lt(items.iconCheckedAt, new Date(Date.now() - MONTH))),
  );
  const rows = await db
    .select({ name: items.name, json: items.serverJson, website: items.websiteUrl })
    .from(items)
    .where(due)
    .orderBy(desc(items.featured), desc(items.popularity))
    .limit(limit);
  const generic = await genericHashes(db);

  let i = 0;
  await Promise.all(
    Array.from({ length: 16 }, async () => {
      while (i < rows.length) {
        const r = rows[i++];
        const found = r.json && (await resolveIcon(r.json, r.website, generic).catch(() => null));
        await db
          .update(items)
          .set({ icon: found?.path ?? null, iconHash: found?.hash ?? null, iconSource: found?.source ?? null, iconCheckedAt: new Date() })
          .where(eq(items.name, r.name));
      }
    }),
  );

  // Newly common images: send their items back through the queue, now skipping that image.
  const nowGeneric = [...(await genericHashes(db))].filter((h) => !generic.has(h));
  if (nowGeneric.length) rememberGeneric(nowGeneric);
  if (nowGeneric.length)
    await db.update(items).set({ icon: null, iconHash: null, iconCheckedAt: null }).where(and(inArray(items.iconHash, nowGeneric), ne(items.iconSource, "upload")));

  const remaining = await db.$count(items, due);
  return { processed: rows.length, remaining, newGenericImages: nowGeneric.length };
}
