"use server";

import { and, eq, isNull, or, sql } from "drizzle-orm";
import { after } from "next/server";
import { getDb } from "@/db/client";
import { items } from "@/db/schema";
import { hit } from "@/lib/limit";
import { getSession } from "@/lib/auth";
import { revalidateCatalog } from "@/lib/catalog";
import { refreshCodeSignals } from "@/lib/code-scan";
import { looksTest } from "@/lib/derive";
import { dropUploads } from "@/lib/file-store";
import { fmt } from "@/lib/i18n/config";
import { actionT } from "@/lib/i18n/server";
import { resolveIcon, storeIcon } from "@/lib/icons";
import { mailConfigured, sendMail } from "@/lib/mail";
import { makerPrefix } from "@/lib/maker";
import { moderate } from "@/lib/moderation";
import { popularityScore } from "@/lib/popularity-score";
import { CONTACT_EMAIL, SITE } from "@/lib/site";
import { DESC_MAX, DESC_MIN, findPackages, type Found, isSubmitKind, lookUpPackage, lookUpRepo, MAX_ITEMS, parseKeys, parseRemote, parseRepo, type SubmitKind, toServerJson } from "@/lib/submit";
import { borrowsName } from "@/lib/submit-guard";
import { ICON_CHARS, parseIcon } from "@/lib/submit-icon";
import { checkRemote, PROOF_PATH } from "@/lib/submit-remote";
import { activeSuspension } from "@/lib/suspension";
import { toRow } from "@/lib/sync";

export type Draft = { repo: string; title: string; description: string; kind: SubmitKind; id: string; keys: string; icon: string }; // icon: "" = found automatically, /icons/… = the one uploaded before, data: = a new one
export type SubmitState = {
  step: "repo" | "details" | "done";
  draft: Draft;
  turn: number; // new on every answer, so the form starts again from `draft`
  update?: boolean; // the person already added this one
  waiting?: boolean; // saved, but an admin looks at the name before it is shown
  found?: Found[]; // packages the repository publishes
  repo?: { owner: string; name: string; stars: number; pushed: string }; // for the card shown beside the form
  error?: string;
  errors?: Partial<Record<keyof Draft, string>>;
  name?: string; // the item's name once saved, or the one already in the catalog
};

// Two sends of one form: "read" looks at the repository and fills in the rest, "publish" checks everything again and
// saves. Nothing from the browser is trusted: the repository must belong to the signed-in GitHub account, and a package
// must name that repository as its source.
export async function submitMcp(prev: SubmitState, f: FormData): Promise<SubmitState> {
  const t = await actionT();
  const s = t.submit;
  const get = (k: string, max: number) => String(f.get(k) ?? "").trim().slice(0, max);
  const kindIn = f.get("kind");
  const draft: Draft = { repo: get("repo", 300), title: get("title", 60), description: get("description", DESC_MAX), kind: isSubmitKind(kindIn) ? kindIn : "npm", id: get("id", 300), keys: get("keys", 700), icon: get("icon", ICON_CHARS) };
  const publish = f.get("intent") === "publish";
  const back = (x: Partial<SubmitState>): SubmitState => ({ step: publish ? "details" : "repo", draft, turn: prev.turn + 1, update: prev.update, found: prev.found, repo: prev.repo, ...x });

  const session = await getSession();
  const prefix = makerPrefix(session?.user.githubLogin);
  if (!session || !prefix) return back({ error: s.connectFirst });
  if (!session.user.emailVerified) return back({ error: t.reviews.verifyFirst });
  const ban = await activeSuspension(session.user.id);
  if (ban) return back({ error: fmt(ban.until ? t.reviews.suspendedUntil : t.reviews.suspendedForever, { date: ban.until?.toISOString().slice(0, 10) ?? "", reason: ban.reason }) });
  if (!hit(`submit:${session.user.id}`, 30, 60 * 60_000)) return back({ error: s.tooMany });

  const at = parseRepo(draft.repo);
  if (!at) return back({ errors: { repo: s.badRepo } });
  if (`io.github.${at.owner.toLowerCase()}/` !== prefix) return back({ errors: { repo: fmt(s.notYours, { login: session.user.githubLogin ?? "" }) } });
  const repo = await lookUpRepo(at.owner, at.repo);
  if (repo === undefined) return back({ error: s.noAnswer });
  if (!repo) return back({ errors: { repo: s.noRepo } });

  const db = await getDb();
  const fullName = `io.github.${repo.owner.login}/${repo.name}`;
  const [had] = await db.select({ name: items.name, source: items.source, title: items.title, json: items.serverJson, icon: items.icon, iconSource: items.iconSource, status: items.status, hiddenAt: items.hiddenAt }).from(items).where(eq(sql`lower(${items.name})`, fullName.toLowerCase()));
  if (had && had.source !== "user") return back({ error: s.already, name: had.name });

  if (!publish) {
    const p = had?.json?.packages?.[0];
    const r = had?.json?.remotes?.[0];
    const vars = p?.environmentVariables ?? r?.headers ?? [];
    const found = await findPackages(repo.owner.login, repo.name);
    const pick = p || r ? { kind: r ? ("remote" as const) : p?.registryType === "pypi" ? ("pypi" as const) : ("npm" as const), id: r?.url ?? p?.identifier ?? "" } : { kind: found[0]?.kind ?? ("npm" as const), id: found[0]?.id ?? "" };
    return back({
      step: "details",
      update: !!had,
      found,
      repo: { owner: repo.owner.login, name: repo.name, stars: repo.stargazers_count, pushed: repo.pushed_at },
      draft: { ...pick, repo: `https://github.com/${repo.owner.login}/${repo.name}`, title: (had?.title ?? repo.name).slice(0, 60), description: (had?.json?.description ?? repo.description ?? "").slice(0, DESC_MAX), keys: vars.map((v) => v.name).join(", "), icon: (had?.iconSource === "upload" && had.icon) || "" },
    });
  }

  const errors: SubmitState["errors"] = {};
  if (draft.title.length < 2) errors.title = s.needTitle;
  else if (looksTest(repo.name, draft.title)) errors.title = s.testName;
  else if (moderate(draft.title) === "word") errors.title = t.reviews.badWords;
  if (draft.description.length < DESC_MIN) errors.description = fmt(s.shortDesc, { n: DESC_MIN });
  else if (moderate(draft.description) === "word") errors.description = t.reviews.badWords;
  const keys = parseKeys(draft.keys);
  if (!keys) errors.keys = s.badKeys;
  let version = "remote";
  if (draft.kind === "remote") {
    const u = parseRemote(draft.id);
    const at = u && (await checkRemote(u, `${repo.owner.login}/${repo.name}`));
    if (!u) errors.id = s.badUrl;
    else if (!at?.mcp) errors.id = s.noServer;
    else if (!at.owned) errors.id = fmt(s.notYourServer, { file: `${u.origin}${PROOF_PATH}`, repo: `https://github.com/${repo.owner.login}/${repo.name}` });
  } else {
    const p = await lookUpPackage(draft.kind, draft.id);
    if (p === undefined) return back({ error: s.noAnswer });
    if (!p) errors.id = s.noPackage;
    else if (!p.repos.includes(`${repo.owner.login}/${repo.name}`.toLowerCase())) errors.id = fmt(s.otherRepo, { repo: `github.com/${repo.owner.login}/${repo.name}` });
    else if (!p.mcp) errors.id = s.notMcp;
    else version = p.version;
  }
  const picture = draft.icon.startsWith("data:") ? parseIcon(draft.icon) : undefined;
  if (picture === null) errors.icon = t.icon.badType;
  if (!keys || Object.keys(errors).length) return back({ errors });

  if (!had && (await db.$count(items, and(eq(items.source, "user"), sql`lower(${items.name}) like ${prefix + "%"}`))) >= MAX_ITEMS) return back({ error: fmt(s.full, { n: MAX_ITEMS }) });

  const icon = picture && (await storeIcon(picture.body, picture.type));
  const json = toServerJson({ owner: repo.owner.login, repo: repo.name, title: draft.title, description: draft.description, kind: draft.kind, id: draft.id, version, keys });
  if (had) json.name = had.name;
  const updated = new Date(repo.pushed_at);
  // A well-known company's name is shown only after an admin has looked. One already approved under this name stays, and
  // what an admin hid stays hidden whatever it is renamed to.
  const blocked = !!had?.hiddenAt && had.status !== "pending";
  const waiting = !blocked && borrowsName(draft.title, json.name) && !(had?.status === "active" && had.title === draft.title);
  const row = {
    ...toRow(json, waiting ? "pending" : "active", updated, new Date()),
    ...(!blocked && { hiddenAt: waiting ? new Date() : null }),
    source: "user",
    stars: repo.stargazers_count,
    popularity: popularityScore({ stars: repo.stargazers_count, downloads: null, updatedAt: updated, domainVerified: false }),
    makerVerifiedAt: new Date(),
    // Back to automatic: the old picture stays until the new one is found below, but not one the maker uploaded.
    ...(icon ? { icon: icon.path, iconHash: icon.hash, iconSource: "upload", iconCheckedAt: new Date() } : draft.icon ? {} : { iconSource: null, ...(had?.iconSource === "upload" && { icon: null, iconHash: null }) }),
  };
  const { name, firstSeenAt: _first, category: _category, ...set } = row;
  const [saved] = await db
    .insert(items)
    .values(row)
    // codeCheckedVersion null: the package may be another one now, so the code is read again below.
    .onConflictDoUpdate({ target: items.name, setWhere: eq(items.source, "user"), set: { ...set, codeCheckedVersion: null, codeSignals: null, popularityCheckedAt: null } })
    .returning({ name: items.name });
  if (!saved) return back({ error: s.already, name }); // the registry sync added it in between
  revalidateCatalog();

  after(async () => {
    const found = draft.icon ? null : await resolveIcon(json, null, new Set()).catch(() => null);
    if (found) await db.update(items).set({ icon: found.path, iconHash: found.hash, iconSource: found.source, iconCheckedAt: new Date() }).where(and(eq(items.name, name), sql`${items.iconSource} is distinct from 'upload'`));
    if (had) await dropUploads([had]);
    // Skips one that is still hidden.
    await refreshCodeSignals(db, 1, name).catch((e) => console.error("code check failed", name, e));
    revalidateCatalog();
    if ((!had || waiting) && mailConfigured()) await sendMail(CONTACT_EMAIL, `[DuoM] ${waiting ? "이름 확인 필요" : "새 MCP 등록"}: ${name}`, [draft.title, draft.description, "", waiting ? "유명한 이름이라 공개하지 않았습니다. 공개하려면:" : `${SITE}/servers/${name}`, `${SITE}/admin`].join("\n")).catch(() => {});
  });
  return back({ step: "done", name, update: !!had, waiting });
}

// Only a server its own maker added here, and not one an admin hid (adding it again would bring it back). One still waiting can go.
export async function removeMcp(f: FormData) {
  const session = await getSession();
  const prefix = makerPrefix(session?.user.githubLogin);
  if (!prefix) return;
  const db = await getDb();
  const gone = await db
    .delete(items)
    .where(and(eq(items.name, String(f.get("name") ?? "")), eq(items.source, "user"), or(isNull(items.hiddenAt), eq(items.status, "pending")), sql`lower(${items.name}) like ${prefix + "%"}`))
    .returning({ icon: items.icon, iconSource: items.iconSource });
  revalidateCatalog();
  after(() => dropUploads(gone));
}
