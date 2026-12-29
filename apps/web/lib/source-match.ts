import { basename, posix } from "node:path";
import * as esbuild from "esbuild";
import { timeLimit } from "./time-limit.ts";
import ts from "typescript";

export type Text = { path: string; text: string };

const js = /\.(?:[cm]?js|jsx)$/i;
const input = /\.(?:[cm]?[jt]s|[jt]sx)$/i;
const base = (path: string) => path.split("/").pop()?.replace(input, "");
const lines = (s: string) => s.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
const clean = (s: string) => lines(s).replace(/^#![^\n\u2028\u2029]*(?:[\n\u2028\u2029]|$)/, "");

function generatedVersion(text: string) {
  const rows = text.split("\n").map(x => x.trimEnd()).filter(x => x && !/^#(?!.*coding[=:])/.test(x));
  return rows.some(x => x.startsWith("__version__ = ")) && rows.every(x =>
    /^__version__ = (?:version = )?(['"])[a-zA-Z0-9.+_-]+\1$/.test(x) ||
    /^__version_tuple__ = (?:version_tuple = )?\(\d+(?:, (?:\d+|'[\w.+-]+'|"[\w.+-]+"))*,?\)$/.test(x) ||
    /^__commit_id__ = (?:commit_id = )?(?:None|'g?[\da-f]+'|"g?[\da-f]+")$/.test(x)
  );
}

// Include the parse tree so that line breaks affecting automatic semicolon insertion survive.
function statements(code: string, jsx = false, link?: (spec: string) => number | undefined) {
  const file = ts.createSourceFile(jsx ? "a.jsx" : "a.js", code, ts.ScriptTarget.Latest, !!link);
  if ((file as ts.SourceFile & { parseDiagnostics: readonly ts.Diagnostic[] }).parseDiagnostics.length) return [];
  function key(node: ts.Node): string {
    if (link && ts.isStringLiteral(node)) {
      const p = node.parent;
      if (((ts.isImportDeclaration(p) || ts.isExportDeclaration(p)) && p.moduleSpecifier === node) ||
        (ts.isCallExpression(p) && p.expression.kind === ts.SyntaxKind.ImportKeyword && p.arguments[0] === node)) {
        const id = link(node.text);
        if (id !== undefined) return "chunk" + id + posix.extname(node.text);
      }
    }
    const children = node.getChildren(file);
    if (children.length) {
      const parts = children.filter(c => c.kind !== ts.SyntaxKind.JSDocComment &&
        !(ts.isStatement(node) && c.kind === ts.SyntaxKind.SemicolonToken));
      return node.kind + "[" + parts.map(key).join(",") + "]";
    }
    const raw = ts.isJsxText(node) ? node.getFullText(file) : node.getText(file);
    const value = ts.isStringLiteral(node) && !raw.includes("\\") ? raw.slice(1, -1) : raw;
    return node.kind + JSON.stringify(value);
  }
  return file.statements.map(key);
}

const settings: ts.CompilerOptions[] = [];
for (const kind of [ts.ModuleKind.ESNext, ts.ModuleKind.CommonJS])
  for (const target of [9, 99, 8, 10, 7, 11, 6, 4, 3, 2])
    for (const useDefineForClassFields of [target >= 9, target < 9])
      settings.push({ module: kind, target, useDefineForClassFields, esModuleInterop: true,
        experimentalDecorators: true, emitDecoratorMetadata: true, removeComments: true });

// transpileModule always preserves const enums. Let tsc inline them with no filesystem host.
function inlineEnums(text: string, options: ts.CompilerOptions) {
  let output = "";
  const file = ts.createSourceFile("entry.ts", text, ts.ScriptTarget.Latest);
  const program = ts.createProgram(["entry.ts"], { ...options, noLib: true, noResolve: true, types: [] }, {
    getSourceFile: name => name === file.fileName ? file : undefined,
    getDefaultLibFileName: () => "", getCurrentDirectory: () => "", getCanonicalFileName: name => name,
    getNewLine: () => "\n", useCaseSensitiveFileNames: () => true, fileExists: () => false,
    readFile: () => undefined, writeFile: (_, code) => { output = code; },
  });
  if (!program.getSyntacticDiagnostics().length) program.emit();
  return output;
}

function javascript(source: Text[], expired: () => boolean) {
  const order = settings.slice();
  const candidates = source.filter(s => input.test(s.path) && !/\.d\.[cm]?ts$/i.test(s.path));
  const chunks = new Map<string, string[][]>();
  let cursor = 0;
  function joined(want: string[]) {
    if (want.length < 2 || candidates.length > 500) return false;
    // Only concatenate whole files. A bag of statements would allow arbitrary splicing.
    while (cursor < candidates.length && !expired()) {
      const s = candidates[cursor++];
      if (!js.test(s.path)) continue;
      const chunk = statements(clean(s.text), s.path.endsWith(".jsx"));
      if (chunk.length) {
        const list = chunks.get(chunk[0]) ?? [];
        list.push(chunk);
        chunks.set(chunk[0], list);
      }
    }
    const used = new Set<string[]>();
    for (let i = 0; i < want.length;) {
      if (expired()) return false;
      const chunk = chunks.get(want[i])?.find(part =>
        !used.has(part) && part.every((v, j) => v === want[i + j]));
      if (!chunk) return false;
      used.add(chunk);
      i += chunk.length;
    }
    return true;
  }
  return (path: string, code: string) => {
    if (!candidates.length || code.length > 1_000_000) return false;
    const want = statements(code, path.endsWith(".jsx"));
    if (!want.length) return false;
    const dir = posix.basename(posix.dirname(path));
    const rank = (s: Text) => Number(posix.basename(posix.dirname(s.path)) === dir);
    const near = candidates.filter(s => base(s.path) === base(path));
    const score = new Map<Text, number>();
    if (near.length > 8) {
      const words = new Set(code.match(/[\w-]{6,}/g));
      for (const s of near) {
        const tokens = new Set(s.text.match(/[\w-]{6,}/g));
        let count = 0;
        for (const token of tokens) if (words.has(token)) count++;
        score.set(s, count / (1 + tokens.size + words.size));
      }
    }
    near.sort((a, b) => rank(b) - rank(a) || (score.get(b) ?? 0) - (score.get(a) ?? 0) ||
      Math.abs(a.text.length - code.length) - Math.abs(b.text.length - code.length));
    if (!near.length && candidates.length === 1) near.push(candidates[0]);
    if (code.includes('Object.defineProperty(exports, "__esModule"')) {
      order.sort((a, b) => Number(b.module === ts.ModuleKind.CommonJS) - Number(a.module === ts.ModuleKind.CommonJS));
    }
    for (const options of order) for (const s of near.slice(0, 8)) {
      for (const jsx of s.path.endsWith("x") ? [4, 2, 1] : [4]) {
        if (expired()) return false;
        if (/\bconst\s+enum\b/.test(s.text) && s.path.endsWith(".ts")) {
          const inlined = statements(inlineEnums(s.text, options));
          if (inlined.length === want.length && inlined.every((v, i) => v === want[i])) return true;
        }
        const result = ts.transpileModule(s.text, { fileName: s.path, reportDiagnostics: true,
          compilerOptions: { ...options, jsx, rewriteRelativeImportExtensions: true } });
        if (result.diagnostics?.length) continue;
        const got = statements(clean(result.outputText), jsx === 1);
        if (got.length === want.length && got.every((v, i) => v === want[i])) {
          order.unshift(...order.splice(order.indexOf(options), 1));
          return true;
        }
      }
    }
    return joined(want);
  };
}

function aliases(files: Map<string, string>) {
  const result = new Map<string, string>();
  try {
    const config = JSON.parse(files.get("tsconfig.json") ?? "{}")?.compilerOptions;
    for (const [key, paths] of Object.entries<unknown>(config?.paths ?? {})) {
      if (key.endsWith("/*") && Array.isArray(paths) && typeof paths[0] === "string" && paths[0].endsWith("/*"))
        result.set(key.slice(0, -1), posix.join(config.baseUrl ?? ".", paths[0].slice(0, -1)));
    }
  } catch { /* No config is evaluated. */ }
  return result;
}

function memory(files: Map<string, string>, until: number): esbuild.Plugin {
  const paths = aliases(files);
  return {
    name: "source",
    setup(build) {
      build.onResolve({ filter: /.*/ }, ({ path, importer, kind }) => {
        if (performance.now() >= until) return { errors: [{ text: "Time limit" }] };
        let id = path;
        if (kind !== "entry-point") {
          if (/^\.{1,2}(\/|$)/.test(path)) id = posix.join(posix.dirname(importer), path);
          else {
            const alias = [...paths].find(([key]) => path.startsWith(key));
            if (!alias) return { path, external: true };
            id = posix.join(alias[1], path.slice(alias[0].length));
          }
        }
        const found = [id, id.replace(/\.([cm]?)js$/, ".$1ts"), id.replace(/\.js$/, ".tsx"),
          ...[".ts", ".tsx", ".js", ".jsx", ".json"].flatMap(ext => [id + ext, id + "/index" + ext])]
          .find(name => files.has(name));
        return found ? { path: found, namespace: "repo" } : { errors: [{ text: "Missing source" }] };
      });
      build.onLoad({ filter: /.*/, namespace: "repo" }, ({ path }) => {
        const loader = /\.tsx$/.test(path) ? "tsx" : /\.jsx$/.test(path) ? "jsx" :
          /\.json$/.test(path) ? "json" : /ts$/.test(path) ? "ts" : "js";
        return { contents: files.get(path), loader };
      });
    },
  };
}

const chunk = /^(?:chunk-[\w-]+|[\w.-]+-[A-Z0-9]{8})\.[cm]?js$/;

// Number chunks in order of first reference. Follow the edges and compare every body too.
function graph(entries: string[], files: Map<string, string>) {
  const queue = entries.slice();
  const keys: string[][] = [];
  for (const name of queue) {
    const text = files.get(name);
    if (!text) return;
    const body = statements(clean(text), false, spec => {
      if (!spec.startsWith("./") || !chunk.test(spec.slice(2))) return;
      const target = spec.slice(2);
      if (!queue.includes(target)) queue.push(target);
      return queue.indexOf(target);
    });
    if (!body.length) return;
    keys.push(body);
  }
  if (queue.length === files.size && new Set(queue).size === queue.length) return JSON.stringify(keys);
}

function versionOf(pkg: Text[]) {
  const manifest = pkg.find(f => f.path === "package.json");
  if (!manifest) return;
  try {
    const version: unknown = JSON.parse(manifest.text)?.version;
    if (typeof version === "string" && /^\d+\.\d+\.\d+([+-][\w.-]+)?$/.test(version)) return version;
  } catch { return; }
}

async function rebuild(pkg: Text[], src: Text[], missing: Text[], until: number) {
  const left = () => until - performance.now();
  const files = new Map(src.filter(s => input.test(s.path) || s.path.endsWith(".json")).map(s => [s.path, s.text]));
  const plugin = memory(files, until);
  const version = versionOf(pkg);
  const passed = new Set<Text>();
  const groups = new Map<string, Text[]>();
  for (const f of missing) {
    const dir = posix.dirname(f.path);
    const list = groups.get(dir) ?? [];
    list.push(f);
    groups.set(dir, list);
  }
  for (const group of groups.values()) {
    const split = group.some(f => chunk.test(posix.basename(f.path)));
    const entries = group.filter(f => !chunk.test(posix.basename(f.path)));
    for (const batch of split ? [entries] : entries.map(f => [f])) {
      if (!batch.length || left() <= 0) return passed;
      const names = batch.map(f => posix.basename(f.path));
      const expected = split ? group : batch;
      if (new Set(expected.map(f => f.path)).size !== expected.length) continue;
      const candidates = names.map(name => {
        const sources = src.filter(f => input.test(f.path) && !/\.d\.[cm]?ts$/.test(f.path));
        const byName = sources.filter(f => base(f.path) === base(name));
        const choices = byName.length ? byName : sources.filter(f => /^(index|cli|main|server)$/.test(base(f.path) ?? ""));
        return choices.sort((a, b) => a.path.length - b.path.length);
      });
      if (candidates.some(list => !list.length)) continue;
      const want = timeLimit(left(), () => graph(names, new Map(expected.map(f => [posix.basename(f.path), f.text]))));
      if (!want) continue;
      const seen = new Set<string>();
      const min = batch.some(f => f.text.length > 500 && f.text.length / f.text.split("\n").length > 300);
      const cjs = names[0].endsWith(".cjs") || /\bmodule\.exports\s*=/.test(batch[0].text);
      attempts: for (const first of candidates[0].slice(0, 4)) {
        const inputs = candidates.map(list => list.find(s => posix.dirname(s.path) === posix.dirname(first.path)) ?? list[0]);
        const entryPoints = Object.fromEntries(inputs.map((s, i) => ["entry" + i, s.path]));
        const shim = 'import { createRequire } from "module"; const require = createRequire(import.meta.url);';
        const banner = !split && inputs.some(s => /\brequire\s*\(/.test(s.text)) &&
          /\bcreateRequire\s*\(import\.meta\.url\)/.test(batch[0].text) ? { js: shim } : undefined;
        const defines = version && inputs.some(s => /\b__VERSION__\b/.test(s.text))
          ? [undefined, { __VERSION__: JSON.stringify(version) }] : [undefined];
        for (const target of ["node18", "esnext", "es2020", "node16"])
          for (const format of split ? ["esm"] as const : cjs ? ["cjs", "esm"] as const : ["esm", "cjs"] as const)
            for (const keepNames of [false, true]) for (const minify of [min, !min]) for (const define of defines) {
              if (left() <= 0) return passed;
              let timer: ReturnType<typeof setTimeout> | undefined;
              try {
                const result = await Promise.race([
                  esbuild.build({ entryPoints, plugins: [plugin], bundle: true, write: false, platform: "node",
                    format, target, keepNames, minify, splitting: split, define, banner, outdir: "out",
                    tsconfigRaw: {}, logLevel: "silent", legalComments: "none" }),
                  new Promise<undefined>(resolve => { timer = setTimeout(() => resolve(undefined), left()); }),
                ]);
                if (!result || left() <= 0) return passed;
                if (result.outputFiles.length !== expected.length) continue;
                const outputs = new Map(result.outputFiles.map(f => [basename(f.path), f.text]));
                const fingerprint = JSON.stringify([...outputs]);
                if (seen.has(fingerprint)) continue;
                if (seen.size < 8) seen.add(fingerprint);
                const keys = timeLimit(left(), () => graph(names.map((_, i) => "entry" + i + ".js"), outputs));
                if (keys === want && left() > 0) {
                  expected.forEach(f => passed.add(f));
                  break attempts;
                }
              } catch { /* Failed builds give no evidence. */ }
              finally { clearTimeout(timer); }
            }
      }
    }
  }
  return passed;
}

export async function matchSource(type: "npm" | "pypi", pkg: Text[], src: Text[], ms = 20000) {
  const until = performance.now() + ms;
  const expired = () => !(performance.now() < until);
  const npm = type === "npm";
  const normalize = npm ? clean : (s: string) => lines(s).replace(/[ \t\n]+$/, "");
  const raw = new Set<string>();
  const startup = new Set<string>();
  for (const s of src) {
    if (expired()) break;
    if (!npm && /\.pth$/i.test(s.path)) startup.add(normalize(s.text));
    else if (npm ? input.test(s.path) : /\.py$/i.test(s.path)) raw.add(normalize(s.text));
  }
  const compiled = javascript(npm ? src : [], expired);
  let files = 0, same = 0;
  const missing: Text[] = [];
  for (const { path, text } of pkg) {
    if (!(npm ? js : /\.(py|pth)$/i).test(path)) continue;
    const code = normalize(text);
    if (!code) continue;
    if (npm && !code.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n\u2028\u2029]*/g, "").trim()) continue;
    if (!npm && !code.includes("coding") && code.split("\n").every(line => /^[ \t]*(?:#.*)?$/.test(line))) continue;
    const exact = !npm && /\.pth$/i.test(path) ? startup : raw;
    files++;
    try {
      if (!expired() && (exact.has(code) || (npm ? timeLimit(until - performance.now(), () => compiled(path, code)) :
        /(^|\/)_version\.py$/.test(path) && generatedVersion(code))) && !expired()) {
        same++;
        continue;
      }
    } catch { /* Unparseable input stays unexplained. */ }
    missing.push({ path, text });
  }
  let passed = new Set<Text>();
  if (npm && missing.length && !expired()) {
    try { passed = await rebuild(pkg, src, missing, until); } catch { /* Fail closed on timeout. */ }
  }
  const other = missing.filter(f => !passed.has(f)).slice(0, 20).map(f => f.path);
  return { files, same: same + passed.size, other };
}
