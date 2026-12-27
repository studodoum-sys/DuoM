// The version to pin each package to, for /api/v1/pins (the "Pin versions" button on /check).
import { cacheLife } from "next/cache";
import { osvSoon } from "./code-scan";
import type { PackageType } from "./package-fetch";
import { choosePin, releaseLists, type Pin } from "./pin-choice";
import { releasesOf } from "./releases";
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

export async function recommended(key: string, read = fresh): Promise<PinAnswer> {
  const [, kind, id] = key.match(KEY) ?? [];
  if (!id) return { state: "none" };
  const type = kind === "npm" ? "npm" : "pypi";
  const all = (await read(type, id))?.candidates;
  if (!all) return { state: "failed" };
  // Asked every time and never cached: a report can come at any minute.
  const known = await osvSoon(all.map((r) => ({ package: { name: id, ecosystem: type === "npm" ? "npm" : "PyPI" }, version: r.version })));
  if (known.some((k) => !k)) return { state: "failed" };
  const pin = choosePin(all, known.map((k) => k ?? []));
  return pin ? { state: "ok", pin } : { state: "none" };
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
  return asked.map((key) => got.get(key) ?? { state: "failed" });
}
