// Downloads one released npm or PyPI package and unpacks it in memory. Nothing in it is run.
import { z } from "zod";
import type { CodeFile } from "./abilities-shared.ts";
import { untar } from "./content/tar.ts";
import { within } from "./within.ts";
import { unzip } from "./zip.ts";

// Room for a package that brings its own data (n8n-mcp: 40 MB with a database inside).
const MAX = { tarball: 45 * 1024 * 1024, unpacked: 130 * 1024 * 1024 };
const MAX_FILE = 10_000_000;

export type PackageType = "npm" | "pypi";
export type PackageCode = {
  version: string;
  files: CodeFile[];
  scripts: Record<string, string>;
  sdist: boolean; // Python only: no wheel, so installing runs setup.py
  deps: string[];
  outside: string[]; // of those, the ones that come from a git or web address and not from the registry: "name@address"
  publisher: string | null; // the npm account, or "GitHub Actions" for a trusted publisher; PyPI does not say
  maintainers: string[]; // npm: the accounts that could publish it then
  provenance: boolean | null; // npm: a signed link to the source it was built from
  archive: string | null; // PyPI: the file's path on its file server, part of the address where its code can be looked at
};

const getJson = (url: string): Promise<unknown> =>
  within(20_000, fetch(url, { headers: { "user-agent": "duom" }, signal: AbortSignal.timeout(20_000) }).then((r) => (r.ok ? r.json() : null)).catch(() => null));

// null: too large, or it did not arrive.
async function download(url: string, max: number) {
  const res = await fetch(url, { signal: AbortSignal.timeout(60_000) }).catch(() => null);
  if (!res?.ok || Number(res.headers.get("content-length") ?? 0) > max) return null;
  const buf = new Uint8Array((await res.arrayBuffer().catch(() => null)) ?? new ArrayBuffer(0));
  return buf.length && buf.length <= max ? buf : null;
}

const NpmVersion = z.object({
  version: z.string(),
  dist: z.object({ tarball: z.string().startsWith("https://registry.npmjs.org/"), attestations: z.unknown().optional() }),
  scripts: z.record(z.string(), z.string()).nullish().catch(null),
  dependencies: z.record(z.string(), z.string()).nullish().catch(null),
  optionalDependencies: z.record(z.string(), z.string()).nullish().catch(null),
  gypfile: z.boolean().nullish().catch(null),
  _npmUser: z.object({ name: z.string() }).nullish().catch(null),
  maintainers: z.array(z.object({ name: z.string() })).nullish().catch(null),
});
async function npmPackage(id: string, version: string | undefined, max: typeof MAX): Promise<PackageCode | null> {
  const meta = NpmVersion.safeParse(await getJson(`https://registry.npmjs.org/${id.replace("/", "%2F")}/${encodeURIComponent(version || "latest")}`)).data;
  const gz = meta && (await download(meta.dist.tarball, max.tarball));
  if (!gz) return null;
  let entries;
  try {
    entries = untar(gz, max.unpacked).files;
  } catch {
    return null; // larger than the limit, or not a gzip tar
  }
  const scripts = { ...meta.scripts };
  // npm's own rule: with a binding.gyp and no install script of its own, installing runs node-gyp, and so what that file says.
  if (!scripts.install && !scripts.preinstall && meta.gypfile !== false && entries.some((f) => /^[^/]+\/binding\.gyp$/.test(f.path))) scripts.install = "node-gyp rebuild (binding.gyp)";
  const deps = { ...meta.dependencies, ...meta.optionalDependencies };
  const outside = Object.entries(deps).filter(([, from]) => /^(git|https?|github|gitlab|bitbucket|gist)\b.*:|^[\w.-]+\/[\w.-]+(#|$)/.test(from)).map(([name, from]) => `${name}@${from}`);
  const dec = new TextDecoder();
  const files = entries
    .filter((f) => /\.([cm]?[jt]sx?|html)$/i.test(f.path) && f.data.length < MAX_FILE && !/\/node_modules\//.test(f.path))
    .map((f) => ({ path: f.path.replace(/^[^/]+\//, ""), text: /html$/i.test(f.path) ? "" : dec.decode(f.data) }));
  return { version: meta.version, files, scripts, sdist: false, deps: Object.keys(deps), outside, publisher: meta._npmUser?.name ?? null, maintainers: meta.maintainers?.map((m) => m.name) ?? [], provenance: !!meta.dist.attestations, archive: null };
}

// The file uvx installs: a pure-Python wheel, else any wheel, else the source archive (which runs setup.py to install).
const PypiRelease = z.object({
  info: z.object({ version: z.string(), requires_dist: z.array(z.string()).nullish() }),
  urls: z.array(z.object({ packagetype: z.string(), filename: z.string(), url: z.string(), size: z.number() })),
});
// Put next to the installed packages, where Python reads it each time it starts.
const PTH = /^([^/]+\.data\/(purelib|platlib)\/)?[^/]+\.pth$/;
async function pypiPackage(id: string, version: string | undefined, max: typeof MAX): Promise<PackageCode | null> {
  const meta = PypiRelease.safeParse(await getJson(`https://pypi.org/pypi/${encodeURIComponent(id)}/${version ? `${encodeURIComponent(version)}/` : ""}json`)).data;
  const wheels = meta?.urls.filter((f) => f.packagetype === "bdist_wheel") ?? [];
  const file = wheels.find((f) => f.filename.endsWith("py3-none-any.whl")) ?? wheels[0] ?? meta?.urls.find((f) => f.packagetype === "sdist" && f.filename.endsWith(".tar.gz"));
  if (!meta || !file?.url.startsWith("https://files.pythonhosted.org/") || file.size > max.tarball) return null;
  const buf = await download(file.url, max.tarball);
  if (!buf) return null;
  const sdist = file.packagetype === "sdist";
  let entries;
  try {
    entries = sdist ? untar(buf, max.unpacked).files : unzip(buf, max.unpacked);
  } catch {
    return null;
  }
  if (!entries) return null;
  const dec = new TextDecoder();
  const files = entries.filter((f) => (f.path.endsWith(".py") || PTH.test(f.path)) && f.data.length < MAX_FILE).map((f) => ({ path: sdist ? f.path.replace(/^[^/]+\//, "") : f.path, text: dec.decode(f.data) }));
  // "httpx>=0.27; extra == 'dev'": only what every install gets.
  const deps = (meta.info.requires_dist ?? []).filter((d) => !/;.*\bextra\b/.test(d)).map((d) => (d.match(/^[\w.-]+/)?.[0] ?? "").toLowerCase().replace(/_/g, "-")).filter(Boolean);
  const outside = (meta.info.requires_dist ?? []).filter((d) => /^[\w.-]+(\[[^\]]*\])?\s*@/.test(d) && !/;.*\bextra\b/.test(d)).map((d) => d.replace(/\s+/g, "").split(";")[0]);
  return { version: meta.info.version, files, scripts: {}, sdist, deps: [...new Set(deps)], outside, publisher: null, maintainers: [], provenance: null, archive: file.url.slice("https://files.pythonhosted.org/".length) };
}

export const fetchPackage = (type: PackageType, id: string, version?: string, max = MAX) => (type === "npm" ? npmPackage : pypiPackage)(id, version, max);

