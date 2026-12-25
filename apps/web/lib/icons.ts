import { createHash } from "node:crypto";
import { and, desc, eq, inArray, isNotNull, isNull, like, lt, ne, notInArray, or, sql } from "drizzle-orm";
import sharp from "sharp";
import type { Db } from "@/db/client";
import { items } from "@/db/schema";
import { dropUploads, getFile, putFile, shrinkIcon } from "./file-store";
import { type ImageType, MIME, usable } from "./image";
import { faviconCandidates, iconSources } from "./icon-sources";
import type { ServerJson } from "./install-config";
import { safeFetch } from "./safe-fetch";

const MONTH = 30 * 86_400_000;
// Items left on the letter tile are looked up again sooner: a failed fetch (rate limit, timeout) should not last a month.
const WEEK = 7 * 86_400_000;
// Never treated as generic or cleared: an upload, or the avatar of the GitHub account the registry verified for the item.
const OWN = ["upload", "account"];
// One image used by this many different makers is a template default (e.g. a framework's stock favicon), not an identity.
const GENERIC_OWNERS = 5;
// GitHub's stock grey picture. avatars.githubusercontent.com/<login> started answering it for every login, so 1,900
// items (Microsoft, MongoDB, GitHub...) stored it as their icon. Never stored again; items holding it are looked up again.
export const GITHUB_STOCK_AVATAR = "2ae73e12cb1e9989929920c4e9da0b02b6f6f8f0bd1944ac9ebfbf6b4dca746b";

// Named by the hash of the image as found, so the same source image always gets the same name (generic-image
// detection compares these), and stored shrunk.
export async function storeIcon(body: Uint8Array, type: ImageType) {
  const hash = createHash("sha256").update(body).digest("hex");
  await putFile(`${hash}.${type}`, await shrinkIcon(body, type), MIME[type]);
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
    const svg = await getFile(r.icon!.split("/").pop()!).catch(() => null);
    const png = svg && (await svgToPng(svg).catch(() => null));
    const stored = png && (await storeIcon(png, "png"));
    await db.update(items).set(stored ? { icon: stored.path, iconHash: stored.hash } : { icon: null, iconHash: null, iconCheckedAt: null }).where(eq(items.name, r.name));
    if (stored) converted++;
  }
  return { svgs: rows.length, converted };
}

// One known image URL (e.g. a GitHub organization avatar), checked and stored like the others.
export async function storeIconFrom(url: string) {
  const img = await firstImage([url], new Set());
  return img ? await storeIcon(img.body, img.type) : null;
}

export async function resolveIcon(s: ServerJson, websiteUrl: string | null, generic: Set<string>) {
  const src = iconSources(s, websiteUrl);
  const reg = await firstImage(src.registry, generic);
  if (reg) return { ...(await storeIcon(reg.body, reg.type)), source: "registry" };
  // Order: registry icon → GitHub avatar of a verified io.github account → the site's favicon → the declared
  // repo owner's GitHub avatar → initials tile.
  // github.com/<login>.png redirects to the account's real picture; the avatar CDN by login now answers a stock image.
  const avatar = (login: string, skip = generic) => firstImage([`https://github.com/${encodeURIComponent(login)}.png?size=128`], skip);
  // The verified account is the maker itself, so its avatar counts even when forks elsewhere reuse it.
  const gh = src.githubLogin && (await avatar(src.githubLogin, new Set([GITHUB_STOCK_AVATAR])));
  if (gh) return { ...(await storeIcon(gh.body, gh.type)), source: "account" };
  for (const site of src.sites) {
    const page = await safeFetch(site, { accept: "text/html", maxBytes: 1024 * 1024 });
    const html = page && /html/i.test(page.type) ? new TextDecoder().decode(page.body) : "";
    const fav = await firstImage(faviconCandidates(html, page?.url ?? site).slice(0, 4), generic);
    if (fav) return { ...(await storeIcon(fav.body, fav.type)), source: "favicon" };
  }
  const owner = src.repoOwner && (await avatar(src.repoOwner));
  if (owner) return { ...(await storeIcon(owner.body, owner.type)), source: "github" };
  return null;
}

async function genericHashes(db: Db) {
  const rows = await db
    .select({ hash: items.iconHash })
    .from(items)
    .where(and(isNotNull(items.iconHash), or(isNull(items.iconSource), notInArray(items.iconSource, OWN))))
    .groupBy(items.iconHash)
    .having(sql`count(distinct ${items.ownerName}) >= ${GENERIC_OWNERS}`);
  // Remembered in the file store too: once their items are cleared, the DB no longer shows those images as common, and
  // without this they were fetched again, became "newly common" again, and the job never finished.
  return new Set([...rows.map((r) => r.hash!), ...(await knownGeneric()), GITHUB_STOCK_AVATAR]);
}

const GENERIC_FILE = "generic-icons.json";
const knownGeneric = async (): Promise<string[]> => {
  const body = await getFile(GENERIC_FILE);
  return body ? JSON.parse(new TextDecoder().decode(body)) : [];
};
const rememberGeneric = async (hashes: string[]) =>
  putFile(GENERIC_FILE, new TextEncoder().encode(JSON.stringify([...new Set([...(await knownGeneric()), ...hashes])])), "application/json");

// Finds icons for up to `limit` listed items, most popular first. Call until remaining is 0.
// `retryMissing`: look again for every item that ended on the initials tile (after the lookup order changes).
export async function refreshIcons(db: Db, limit = 200, retryMissing = false) {
  // A server withdrawn from the registry takes its maker's upload with it.
  const gone = await db.select({ name: items.name, icon: items.icon, iconSource: items.iconSource }).from(items).where(and(eq(items.iconSource, "upload"), eq(items.status, "deleted")));
  if (gone.length) {
    await db.update(items).set({ icon: null, iconHash: null, iconSource: null }).where(inArray(items.name, gone.map((g) => g.name)));
    await dropUploads(gone);
  }
  // Items still on GitHub's stock picture go back in the queue (it is skipped now, so this runs dry by itself).
  await db.update(items).set({ iconCheckedAt: null }).where(and(eq(items.iconHash, GITHUB_STOCK_AVATAR), isNotNull(items.iconCheckedAt)));
  if (retryMissing)
    await db.update(items).set({ iconCheckedAt: null }).where(and(eq(items.type, "mcp"), isNull(items.icon), or(isNull(items.iconSource), ne(items.iconSource, "upload"))));
  const due = and(
    eq(items.type, "mcp"), // other types get their icon on import
    eq(items.status, "active"),
    eq(items.listed, true),
    or(isNull(items.iconSource), ne(items.iconSource, "upload")),
    or(
      isNull(items.iconCheckedAt),
      lt(items.iconCheckedAt, new Date(Date.now() - MONTH)),
      and(isNull(items.icon), lt(items.iconCheckedAt, new Date(Date.now() - WEEK))),
    ),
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
  if (nowGeneric.length) await rememberGeneric(nowGeneric);
  if (nowGeneric.length)
    await db.update(items).set({ icon: null, iconHash: null, iconCheckedAt: null }).where(and(inArray(items.iconHash, nowGeneric), or(isNull(items.iconSource), notInArray(items.iconSource, OWN))));

  const remaining = await db.$count(items, due);
  return { processed: rows.length, remaining, newGenericImages: nowGeneric.length };
}
