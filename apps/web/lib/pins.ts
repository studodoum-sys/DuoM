// The version to pin each package to, for /api/v1/pins (the "Pin versions" button on /check).
import { cacheLife } from "next/cache";
import { gains, type Gains } from "./changes";
import { osvSoon } from "./code-scan";
import { makerOnly } from "./maker-advisories";
import type { PackageType } from "./package-fetch";
import { choosePin, longerPin, powerful, releaseLists, type Pin } from "./pin-choice";
import { queue } from "./queue";
import { savedReading } from "./reading";
import { releasesOf } from "./releases";
import { VERSION } from "./versions";
import { within } from "./within";

export type PinAnswer = { state: "ok"; pin: Pin } | { state: "none" | "failed" };
const KEY = /^(npm|pypi):([\w@./~-]{1,214})$/;
const MAX = 50;
const AT_ONCE = 6; // a package's list of releases can be megabytes, and the server has 1 GB

export async function releases(type: PackageType, id: string) {
  "use cache";
  const all = await within(8000, releasesOf(type, id, 0));
  if (all) cacheLife("hours");
  else cacheLife("minutes");
  return all && releaseLists(all);
}

const pinOf = (key: string) => recommended(key, releases);
// A job runs outside Next, where there is no cache to ask.
const fresh: typeof releases = async (type, id) => {
  const all = await within(30_000, releasesOf(type, id, 0));
  return all && releaseLists(all);
};

// Whether npm or PyPI has no such version of a package. Its list is read by the package's name alone. A list kept for hours may
// lack a version of today, so "no" is asked again. false too when there is no answer.
export async function noSuchVersion(key: string, version: string): Promise<boolean> {
  const [, kind, id] = key.match(KEY) ?? [];
  if (!id) return false;
  const type = kind === "npm" ? "npm" : "pypi";
  const same = (v: string) => (type === "npm" ? v === version : v.replace(/(\.0)+$/, "") === version.replace(/(\.0)+$/, "")); // PyPI: 1.2 is 1.2.0
  for (const read of [releases, fresh]) {
    const all = await within(3000, read(type, id)).catch(() => null);
    if (!all || all.versions.some(same)) return false;
  }
  return true;
}

export async function recommended(key: string, read = fresh): Promise<PinAnswer> {
  const [, kind, id] = key.match(KEY) ?? [];
  if (!id) return { state: "none" };
  const type = kind === "npm" ? "npm" : "pypi";
  const all = (await read(type, id))?.candidates;
  if (!all) return { state: "failed" };
  // Asked every time and never cached: a report can come at any minute.
  const known = await osvSoon(all.map((r) => ({ package: { name: id, ecosystem: type === "npm" ? "npm" : "PyPI" }, version: r.version })));
  if (known.some((k) => !k)) return { state: "failed" };
  const problems = known.map((k) => k ?? []);
  const pin = choosePin(all, problems);
  if (!pin) return { state: "none" };
  const longer = longerPin(all, problems, pin);
  return { state: "ok", pin: longer && (await isPowerful(type, id, [pin.version, pin.newest])) ? longer : pin };
}

const inTurn = queue(AT_ONCE);
// From the first of these versions DuoM has read. None read, or no answer in time: the ordinary week.
function isPowerful(type: PackageType, id: string, versions: string[]): Promise<boolean | null> {
  return within(4000, inTurn(async () => {
    for (const v of new Set(versions)) {
      const code = await savedReading(type, id, v, true);
      if (code) return powerful(code);
    }
    return false;
  })).catch(() => null);
}
// What changing from the version someone runs to another brings, from code DuoM read before. A version that was not read is
// not downloaded for this: npm and PyPI would learn it, and only names go there.
export async function gainsBetween({ type, id }: { type: PackageType; id: string }, from: string, to: string): Promise<Gains | null> {
  const read = (version: string) => savedReading(type, id, version);
  return within(4000, inTurn(async () => gains(await read(from), await read(to)))).catch(() => null);
}
export async function gainsFor(servers: { key?: unknown; version?: unknown }[], answers: PinAnswer[]): Promise<(Gains | null)[]> {
  return Promise.all(answers.map(async (a, i) => {
    const [, kind, id] = String(servers[i].key ?? "").match(KEY) ?? [];
    const from = servers[i].version;
    if (a.state !== "ok" || typeof from !== "string" || !VERSION.test(from) || from === a.pin.version) return null;
    return gainsBetween({ type: kind === "npm" ? "npm" : "pypi", id }, from, a.pin.version);
  }));
}

// One answer per question, in the same order.
export async function pinsFor(servers: { key?: unknown }[]): Promise<PinAnswer[]> {
  const asked = servers.slice(0, MAX).map((s) => String(s.key ?? ""));
  const keys = [...new Set(asked)];
  const got = new Map<string, PinAnswer>();
  let i = 0;
  await Promise.all(Array.from({ length: AT_ONCE }, async () => {
    while (i < keys.length) {
      const key = keys[i++];
      got.set(key, await pinOf(key).catch((): PinAnswer => ({ state: "failed" })));
    }
  }));
  const only = await makerOnly([...got.values()].flatMap((a) => (a.state === "ok" ? (a.pin.ids ?? []) : [])));
  return asked.map((key) => {
    const a = got.get(key) ?? { state: "failed" };
    const mine = a.state === "ok" ? [...only].filter(([id]) => a.pin.ids?.includes(id)) : [];
    return a.state === "ok" && mine.length ? { ...a, pin: { ...a.pin, makerOnly: mine.map(([id]) => id), makerSince: Object.fromEntries(mine) } } : a;
  });
}
