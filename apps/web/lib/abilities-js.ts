// Reads one JavaScript or TypeScript file for lib/abilities.ts. The parser is TypeScript's own.
import ts from "typescript";
import { ADDRESS, type Call, commandOf, EMAIL, filePath, hostOf, joined, type Kind, known, LINK, oneLine, OWN, place, type Registered, RUNS_TOOL, type Site, type Span, SYSTEM_ENV, TOOL_NAME, type Unit, UNKNOWN } from "./abilities-shared.ts";
import { SECRET } from "./content/skill-scan.ts";
import type { Signal } from "./signals.ts";

const FS_WRITES = new Set(["writeFile", "writeFileSync", "appendFile", "appendFileSync", "createWriteStream", "copyFile", "copyFileSync", "cp", "cpSync", "rename", "renameSync", "outputFile", "outputFileSync", "outputJson", "writeJson", "writeJSON", "writeJsonSync", "move", "copy"]);
const FS_DELETES = new Set(["rm", "rmSync", "unlink", "unlinkSync", "rmdir", "rmdirSync", "remove", "removeSync", "emptyDir", "emptyDirSync"]);
const FS_READS = new Set(["readFile", "readFileSync", "createReadStream", "readJson", "readJSON", "readJsonSync"]);
// The same through an open file: fs.write(fd, ...).
const FD_WRITES = new Set(["write", "writeSync", "writev", "writevSync", "ftruncate", "ftruncateSync"]);
const FD_READS = new Set(["read", "readSync", "readv", "readvSync"]);
const RUNS = new Set(["exec", "execSync", "execFile", "execFileSync", "spawn", "spawnSync", "fork"]);
const RUNNERS = new Set(["execa", "cross-spawn", "zx", "shelljs", "node-pty", "tinyexec", "nano-spawn"]);
const HTTP = new Set(["axios", "got", "node-fetch", "undici", "ky", "superagent", "needle", "request", "cross-fetch", "ofetch", "http", "https", "http2", "ws", "socket.io-client", "eventsource"]);
const HTTP_CALLS = new Set(["default", "fetch", "get", "post", "put", "patch", "delete", "head", "request", "connect", "stream", "WebSocket", "EventSource", "io", "ofetch", "$fetch"]);
const MODULE: Record<string, string> = { "fs/promises": "fs", "fs-extra": "fs", "graceful-fs": "fs", "timers/promises": "timers" };

type Ref = { mod: string; member?: string };
// The global fetch is undici's.
const FETCH: Ref = { mod: "undici", member: "fetch" };
// What a name stands for: a module (or part of one), or the expression it was given. Neither: something the code does not say.
// open: declared without a value, so its first assignment gives it one ("var DIR;" ... "DIR = path.join(...)" in bundles).
// plain: a parameter or a variable with one name, which may hold anything.
type Bound = { ref?: Ref; v?: ts.Expression; open?: boolean; plain?: boolean };
// A parsed file with the names each block and function declares: in a bundle one name means many things.
// nodes: every node of the tree in order, so it is walked once.
type Read = { path: string; sf: ts.SourceFile; nodes: ts.Node[]; scopes: Map<ts.Node, Map<string, Bound>>; fns: Map<string, Span[]>; inits: Map<number, Span | null>; defs: { pos: number; to: number }[] };

const span = (n: ts.Node): Span => ({ from: n.pos, to: n.end });
const moduleName = (s: string) => {
  const m = s.replace(/^node:/, "");
  return MODULE[m] ?? m;
};

// Parentheses, `as` casts, await, and the last part of (0, x.exec): what is left is the expression that counts.
function bare(n: ts.Expression): ts.Expression {
  for (;;) {
    if (ts.isParenthesizedExpression(n) || ts.isAsExpression(n) || ts.isNonNullExpression(n) || ts.isAwaitExpression(n) || ts.isSatisfiesExpression(n) || ts.isTypeAssertionExpression(n)) n = n.expression;
    else if (ts.isBinaryExpression(n) && n.operatorToken.kind === ts.SyntaxKind.CommaToken) n = n.right;
    else return n;
  }
}
const text = (n: ts.Node) => (ts.isIdentifier(n) || ts.isStringLiteralLike(n) || ts.isPrivateIdentifier(n) ? n.text : null);
const member = (n: ts.Expression) => (ts.isPropertyAccessExpression(n) ? n.name.text : ts.isElementAccessExpression(n) && ts.isStringLiteralLike(n.argumentExpression) ? n.argumentExpression.text : null);
const isBlock = (n: ts.Node) => ts.isBlock(n) || ts.isCaseBlock(n) || ts.isModuleBlock(n) || ts.isCatchClause(n) || ts.isForStatement(n) || ts.isForOfStatement(n) || ts.isForInStatement(n) || ts.isClassStaticBlockDeclaration(n);
const isFn = (n: ts.Node): n is ts.FunctionLikeDeclaration => ts.isFunctionDeclaration(n) || ts.isFunctionExpression(n) || ts.isArrowFunction(n) || ts.isMethodDeclaration(n);

// The name a class, a function or an object has: its own, or the variable it is given to.
function nameOf(n: ts.Node): string | null {
  const p = n.parent;
  if (ts.isVariableDeclaration(p) && ts.isIdentifier(p.name)) return p.name.text;
  if (ts.isBinaryExpression(p) && p.operatorToken.kind === ts.SyntaxKind.EqualsToken && ts.isIdentifier(p.left)) return p.left.text;
  return (ts.isClassLike(n) || isFn(n)) && n.name ? text(n.name) : null;
}
// What a method belongs to: its class, the variable its object is given to, or the function that returns its object.
function ownerOf(n: ts.Node): { name: string | null; returned: boolean } | null {
  const o = n.parent;
  if (ts.isClassLike(o)) return { name: nameOf(o), returned: false };
  if (!ts.isObjectLiteralExpression(o)) return null;
  let p = o.parent;
  while (ts.isParenthesizedExpression(p) || ts.isAsExpression(p) || ts.isSatisfiesExpression(p)) p = p.parent;
  if (!ts.isReturnStatement(p) && !ts.isArrowFunction(p)) return { name: nameOf(o), returned: false };
  const maker = ts.isArrowFunction(p) ? p : ts.findAncestor(p, ts.isFunctionLike);
  return maker ? { name: nameOf(maker), returned: true } : null;
}

// The nearest declaration of a name around the place it is used at.
function bound(f: Read, id: ts.Identifier): Bound | null {
  for (let p: ts.Node = id.parent; ; p = p.parent) {
    const b = f.scopes.get(p)?.get(id.text);
    if (b) return b;
    if (ts.isSourceFile(p)) return null;
  }
}

// What a name was given, or a field of the class around it: this.client.
function valueOf(f: Read, n: ts.Expression): Bound | null {
  if (ts.isIdentifier(n)) return bound(f, n);
  if (!ts.isPropertyAccessExpression(n) || n.expression.kind !== ts.SyntaxKind.ThisKeyword) return null;
  const owner = ts.findAncestor(n, ts.isClassLike);
  return (owner && f.scopes.get(owner)?.get(`this.${n.name.text}`)) ?? null;
}

// axios.create({ baseURL }), got.extend(...), ky.create(...): a client, whose requests go to its own address.
function clientOf(f: Read, raw: ts.Expression, depth = 0): ts.CallExpression | null {
  const n = bare(raw);
  if (ts.isCallExpression(n)) {
    const ref = refOf(f, n.expression);
    return ref && HTTP.has(ref.mod) && /(^|\.)(create|extend)$/.test(ref.member ?? "") ? n : null;
  }
  // options.client ?? axios.create()
  if (ts.isBinaryExpression(n) && depth < 4) return clientOf(f, n.left, depth + 1) ?? clientOf(f, n.right, depth + 1);
  const v = depth < 4 ? valueOf(f, n)?.v : null;
  return v ? clientOf(f, v, depth + 1) : null;
}
// The client a call goes through: client.get(...), this.http.post(...), client({ url }).
const throughClient = (f: Read, callee: ts.Expression) => (HTTP_CALLS.has(member(callee) ?? "") && ts.isPropertyAccessExpression(callee) ? clientOf(f, callee.expression) : null) ?? (ts.isCallExpression(callee) ? null : clientOf(f, callee));

// The module or module member an expression stands for: fs, fs.readFile, require("fs").promises, promisify(exec).
function refOf(f: Read, raw: ts.Expression, depth = 0): Ref | null {
  const n = bare(raw);
  if (depth > 6) return null;
  if (ts.isIdentifier(n)) {
    const b = bound(f, n);
    // axios_default, axios$1: axios packed into a bundle.
    return b?.ref ?? (/^axios(?=$|[_$\d])/.test(n.text) ? { mod: "axios" } : n.text === "fetch" && !b?.v ? FETCH : null);
  }
  const field = valueOf(f, n)?.ref;
  if (field) return field;
  // options.fetch ?? fetch
  if (ts.isBinaryExpression(n) && /^(\?\?|\|\|)$/.test(n.operatorToken.getText(f.sf))) return refOf(f, n.left, depth + 1) ?? refOf(f, n.right, depth + 1);
  if (ts.isCallExpression(n)) {
    const callee = bare(n.expression);
    const arg = n.arguments[0];
    if (!arg) return null;
    if (ts.isPropertyAccessExpression(callee) && callee.name.text === "bind") return refOf(f, callee.expression, depth + 1);
    if ((ts.isIdentifier(callee) && /^(require|__require\d*)$/.test(callee.text)) || callee.kind === ts.SyntaxKind.ImportKeyword || (ts.isPropertyAccessExpression(callee) && callee.name.text === "require"))
      return ts.isStringLiteralLike(arg) ? { mod: moduleName(arg.text) } : null;
    // __toESM(require("fs"), 1), __importStar(require("fs")), promisify(exec)
    return /^(__toESM\d*|__importStar|__importDefault|_interop\w*|promisify|tslib_\w+|[\w$]{1,3})$/.test(text(callee) ?? member(callee) ?? "") ? refOf(f, arg, depth + 1) : null;
  }
  const name = member(n);
  if (name === null || !(ts.isPropertyAccessExpression(n) || ts.isElementAccessExpression(n))) return null;
  if (name === "fetch" && /^(globalThis|window|self|global)$/.test(text(n.expression) ?? "")) return FETCH;
  const base = refOf(f, n.expression, depth + 1);
  if (!base) return null;
  if (!base.member || base.member === "default" || base.member === "promises") return { mod: base.mod, member: name };
  return { mod: base.mod, member: `${base.member}.${name}` };
}

// The text an expression gives, as far as the code itself says: constants, templates, a + b, path.join, os.homedir().
function textOf(f: Read, raw: ts.Expression | undefined, depth = 0): string {
  if (!raw || depth > 8) return UNKNOWN;
  const n = bare(raw);
  const go = (x: ts.Expression) => textOf(f, x, depth + 1);
  if (ts.isStringLiteralLike(n) || ts.isNumericLiteral(n)) return n.text;
  if (ts.isTemplateExpression(n)) return n.head.text + n.templateSpans.map((s) => go(s.expression) + s.literal.text).join("");
  if (ts.isIdentifier(n)) {
    if (n.text === "__dirname" || n.text === "__filename") return OWN;
    const v = bound(f, n)?.v;
    return v ? go(v) : UNKNOWN;
  }
  if (ts.isBinaryExpression(n)) {
    if (n.operatorToken.kind === ts.SyntaxKind.PlusToken) return go(n.left) + go(n.right);
    // process.env.API_URL || "https://api.x.com": the default is what the code itself names.
    if (n.operatorToken.kind === ts.SyntaxKind.BarBarToken || n.operatorToken.kind === ts.SyntaxKind.QuestionQuestionToken) {
      const l = go(n.left);
      return l === UNKNOWN ? go(n.right) : l;
    }
  }
  if (ts.isConditionalExpression(n)) {
    const a = go(n.whenTrue);
    return a === UNKNOWN ? go(n.whenFalse) : a;
  }
  if (ts.isCallExpression(n)) {
    const name = member(bare(n.expression)) ?? text(bare(n.expression));
    const ref = refOf(f, n.expression);
    const called = ref?.member ?? name ?? "";
    if (/(^|\.)homedir$/.test(called)) return "~";
    if (/(^|\.)tmpdir$/.test(called)) return "/tmp";
    if (/(^|\.)cwd$/.test(called)) return ".";
    if (/(^|\.)fileURLToPath$/.test(called)) return go(n.arguments[0]);
    if (called === "require.resolve") return OWN;
    if (ref?.mod === "path" || (ref?.mod ?? "") === "" && /^(path\w*|import_\w*path\w*)\./i.test(n.expression.getText(f.sf).slice(0, 60))) {
      const fn = called.split(".").at(-1) ?? "";
      if (/^(join|resolve)$/.test(fn)) return joined(n.arguments.map(go));
      if (fn === "dirname") return go(n.arguments[0]).replace(/(?<=.)\/[^/]*$/, "");
      if (fn === "normalize") return go(n.arguments[0]);
      return UNKNOWN;
    }
    // ["a", "b"].join("\n"), `...`.trim()
    if (ts.isPropertyAccessExpression(n.expression)) {
      const on = bare(n.expression.expression);
      if (name === "join" && ts.isArrayLiteralExpression(on)) return on.elements.map(go).join(n.arguments[0] ? go(n.arguments[0]) : ",");
      if (name === "trim" || name === "toString" || name === "replace" || name === "dedent") return go(on);
    }
  }
  if (ts.isTaggedTemplateExpression(n)) return go(n.template);
  // new URL("../data.json", import.meta.url), import.meta.dirname
  if (ts.isNewExpression(n) && text(n.expression) === "Request") return go(n.arguments?.[0] ?? n);
  if (ts.isNewExpression(n) && text(n.expression) === "URL") return n.arguments?.[1] ? (go(n.arguments[1]) === OWN ? joined([OWN, go(n.arguments[0])]) : go(n.arguments[1])) : go(n.arguments?.[0] ?? n);
  if (ts.isPropertyAccessExpression(n) && ts.isMetaProperty(n.expression)) return OWN;
  const name = member(n);
  if (name !== null && ts.isPropertyAccessExpression(n)) {
    if (isEnv(f, n.expression)) return /^(HOME|USERPROFILE)$/.test(name) ? "~" : UNKNOWN;
    const field = valueOf(f, n)?.v;
    if (field) return go(field);
    // An object of constants: URLS.api, this.urls.api
    const obj = valueOf(f, bare(n.expression))?.v;
    const lit = obj ? bare(obj) : null;
    if (lit && ts.isObjectLiteralExpression(lit)) {
      const p = lit.properties.find((x): x is ts.PropertyAssignment => ts.isPropertyAssignment(x) && text(x.name) === name);
      if (p) return go(p.initializer);
    }
  }
  return UNKNOWN;
}

// process.env, or a name given to it. A parameter called env counts when a setting is read from it: env.API_KEY.
function isEnv(f: Read, raw: ts.Expression): boolean {
  const n = bare(raw);
  if (ts.isPropertyAccessExpression(n)) return n.name.text === "env" && ts.isIdentifier(n.expression) && /^(process|Bun)$|process\d*$/.test(n.expression.text);
  if (!ts.isIdentifier(n)) return false;
  const b = bound(f, n);
  if (b?.ref) return b.ref.mod === "process" && b.ref.member === "env";
  if (b?.v) return ts.isPropertyAccessExpression(bare(b.v)) && isEnv(f, b.v);
  return n.text === "env" && ts.isPropertyAccessExpression(n.parent) && /^[A-Z][A-Z\d_]+$/.test(n.parent.name.text);
}

// First pass: the names a file declares.
function declare(path: string, sf: ts.SourceFile): Read {
  const f: Read = { path, sf, nodes: [], scopes: new Map(), fns: new Map(), inits: new Map(), defs: [] };
  const fn = (name: string | null, n: ts.Node) => {
    if (name) f.fns.set(name, [...(f.fns.get(name) ?? []), span(n)]);
  };
  // save() of class Store: under "save", and under "Store.save" for who knows the object.
  const method = (name: string | null, n: ts.Node, value = n) => {
    fn(name, value);
    const owner = ownerOf(n);
    if (name && owner?.name) fn(`${owner.name}.${name}`, value);
    if (owner?.name && owner.returned) f.defs.push({ pos: value.pos, to: value.end });
  };
  // hoist: `var` belongs to the whole function, not to its block.
  const put = (name: string, at: ts.Node, b: Bound, hoist = false) => {
    let s = at.parent;
    while (!ts.isSourceFile(s) && !(ts.isFunctionLike(s) || (!hoist && isBlock(s)))) s = s.parent;
    const names = f.scopes.get(s) ?? new Map<string, Bound>();
    f.scopes.set(s, names);
    // The first value given stays; a bare second "var x;" says nothing new.
    if (!names.has(name) || names.get(name)?.open) names.set(name, b);
  };
  // this.client = ..., or client = ... in the class body: the first value given counts.
  const field = (owner: ts.Node | undefined, name: string, v: ts.Expression) => {
    if (!owner) return;
    const names = f.scopes.get(owner) ?? new Map<string, Bound>();
    f.scopes.set(owner, names);
    if (!names.has(`this.${name}`)) names.set(`this.${name}`, given(v));
    if (clientOf(f, v)) fn(name, v);
  };
  const given = (v: ts.Expression): Bound => {
    const ref = refOf(f, v);
    return ref ? { ref } : { v };
  };
  // const { a, b: [c], d = "x" } = ...: names whose values the code does not say, but for their defaults.
  const unpack = (p: ts.BindingPattern, at: ts.Node, ref: Ref | null, hoist: boolean) => {
    for (const e of p.elements) {
      if (!ts.isBindingElement(e)) continue;
      const from = text(e.propertyName ?? e.name);
      if (!ts.isIdentifier(e.name)) unpack(e.name, at, null, hoist);
      else put(e.name.text, at, ref && !ref.member && from ? { ref: { mod: ref.mod, member: from } } : e.initializer ? given(e.initializer) : {}, hoist);
    }
  };
  const visit = (n: ts.Node): void => {
    f.nodes.push(n);
    if (ts.isImportDeclaration(n) && ts.isStringLiteral(n.moduleSpecifier)) {
      const mod = moduleName(n.moduleSpecifier.text);
      const c = n.importClause;
      if (c?.name) put(c.name.text, n, { ref: { mod, member: "default" } });
      if (c?.namedBindings && ts.isNamespaceImport(c.namedBindings)) put(c.namedBindings.name.text, n, { ref: { mod } });
      if (c?.namedBindings && ts.isNamedImports(c.namedBindings)) for (const e of c.namedBindings.elements) put(e.name.text, n, { ref: { mod, member: (e.propertyName ?? e.name).text } });
    } else if (ts.isVariableDeclaration(n) || ts.isParameter(n)) {
      const hoist = ts.isVariableDeclaration(n) && !(ts.getCombinedNodeFlags(n) & ts.NodeFlags.BlockScoped) && !ts.isCatchClause(n.parent);
      if (!ts.isIdentifier(n.name)) unpack(n.name, n, n.initializer ? refOf(f, n.initializer) : null, hoist);
      else if (!n.initializer) put(n.name.text, n, { open: ts.isVariableStatement(n.parent.parent), plain: true }, hoist);
      else {
        put(n.name.text, n, { ...given(n.initializer), plain: true }, hoist);
        // A class is counted where it is met below.
        if (holdsCode(f, n.initializer) && !ts.isClassLike(bare(n.initializer))) fn(n.name.text, bare(n.initializer));
      }
    } else if (ts.isBinaryExpression(n) && n.operatorToken.kind === ts.SyntaxKind.EqualsToken && ts.isIdentifier(n.left)) {
      const b = bound(f, n.left);
      if (b?.open) Object.assign(b, given(n.right), { open: false });
    } else if (ts.isBinaryExpression(n) && n.operatorToken.kind === ts.SyntaxKind.EqualsToken && ts.isPropertyAccessExpression(n.left) && n.left.expression.kind === ts.SyntaxKind.ThisKeyword) {
      field(ts.findAncestor(n, ts.isClassLike), n.left.name.text, n.right);
    } else if (ts.isPropertyDeclaration(n) && n.initializer) {
      if (isFn(n.initializer)) method(text(n.name), n, n.initializer);
      else field(n.parent, text(n.name) ?? "", n.initializer);
    }
    else if (ts.isPropertyAssignment(n) && isFn(n.initializer)) method(text(n.name), n, n.initializer);
    else if (ts.isMethodDeclaration(n)) method(text(n.name), n);
    else if (ts.isFunctionDeclaration(n)) fn(n.name?.text ?? null, n);
    else if (ts.isClassLike(n)) {
      fn(nameOf(n), n);
      const made = n.members.find((m) => ts.isConstructorDeclaration(m) && !!m.body);
      f.inits.set(n.pos, made ? span(made) : null);
    }
    if ((ts.isFunctionDeclaration(n) || ts.isClassDeclaration(n)) && n.name) put(n.name.text, n, {});
    ts.forEachChild(n, visit);
  };
  visit(sf);
  return f;
}

// Second pass: where the code uses an ability.
function sitesOf(f: Read): Site[] {
  const sites: Site[] = [];
  const add = (kind: Kind, value: string, n: ts.Node) => void sites.push({ kind, value: value.slice(0, 160), pos: n.getStart(f.sf) });
  const envRead = (name: string | null, n: ts.Node) => {
    if (name && !SYSTEM_ENV.test(name) && /^[A-Za-z_]\w*$/.test(name)) add("env", name, n);
  };
  // Does the code keep this address under a name that says it is one to talk to?
  const named = (n: ts.Node): boolean => {
    for (let c = n, p = n.parent, i = 0; p && i < 6; c = p, p = p.parent, i++) {
      const name = ts.isVariableDeclaration(p) || ts.isPropertyAssignment(p) || ts.isPropertyDeclaration(p) || ts.isParameter(p) || ts.isBindingElement(p) ? text(p.name)
        : ts.isBinaryExpression(p) && p.operatorToken.kind === ts.SyntaxKind.EqualsToken && c === p.right ? (member(bare(p.left)) ?? text(bare(p.left))) : null;
      if (name !== null) {
        if (LINK.test(name)) return false;
        if (ADDRESS.test(name)) return true;
        if (!ts.isPropertyAssignment(p)) return false; // baseUrls = { search: "https://..." }: the outer name decides
      }
      if (ts.isNewExpression(p) && text(p.expression) === "URL") return true;
      if (ts.isCallExpression(p) || ts.isNewExpression(p) || ts.isArrayLiteralExpression(p) || isFn(p) || ts.isStatement(p)) return false;
    }
    return false;
  };
  const visit = (n: ts.Node): void => {
    if (ts.isStringLiteralLike(n) || ts.isTemplateExpression(n)) {
      const head = ts.isTemplateExpression(n) ? n.head.text : n.text;
      if (/^(https?|wss?):\/\//i.test(head)) {
        // "https://" + HOST + "/x": the whole sum
        let sum: ts.Expression = n;
        while (ts.isBinaryExpression(sum.parent) && sum.parent.operatorToken.kind === ts.SyntaxKind.PlusToken && sum.parent.left === sum) sum = sum.parent;
        const url = textOf(f, sum);
        const host = /\s/.test(url) ? null : hostOf(url);
        if (host && host !== UNKNOWN && named(n)) add("hosts", host, n);
      }
    } else if ((ts.isPropertyAccessExpression(n) || ts.isElementAccessExpression(n)) && isEnv(f, n.expression)) envRead(member(n), n);
    else if (ts.isVariableDeclaration(n) && ts.isObjectBindingPattern(n.name) && n.initializer && isEnv(f, n.initializer)) for (const e of n.name.elements) envRead(text(e.propertyName ?? e.name), e);
    else if (ts.isCallExpression(n) || ts.isNewExpression(n)) call(n);
  };
  const call = (n: ts.CallExpression | ts.NewExpression) => {
    const callee = bare(n.expression);
    const args = n.arguments ?? [];
    const name = ts.isIdentifier(callee) ? callee.text : null;
    const ref = refOf(f, callee);
    const last = ref?.member?.split(".").at(-1) ?? "";
    // fetch(url), https.request({ hostname }), axios({ url })
    const addressIn = (raw: ts.Expression | undefined) => {
      const arg = raw && bare(raw);
      const options = arg && ts.isObjectLiteralExpression(arg) ? arg.properties.filter(ts.isPropertyAssignment) : [];
      const opt = (re: RegExp) => options.find((p) => re.test(text(p.name) ?? ""))?.initializer;
      return { url: options.length ? textOf(f, opt(/^(url|uri|baseURL|prefixUrl)$/) ?? opt(/^(hostname|host)$/)) : textOf(f, arg), options: options.length > 0 };
    };
    const net = (raw: ts.Expression | undefined, client?: ts.CallExpression) => {
      let to = addressIn(raw);
      // A path, or an address the code does not say, goes to the client's own.
      if (client && !/^(https?|wss?):\/\//i.test(to.url)) to = addressIn(client.arguments[0]);
      const { url, options } = to;
      if (/^(\/|\.|data:|file:|blob:)/.test(url)) return;
      const at = hostOf(/^(https?|wss?):\/\//i.test(url) ? url : `https://${url}`);
      if (at) add("hosts", url.includes("://") || options ? at : UNKNOWN, n);
      else if (/^(https?|wss?):\/\/\*/i.test(url) || url.startsWith(UNKNOWN)) add("hosts", UNKNOWN, n);
    };
    const client = throughClient(f, callee);
    if (client) return net(args[0], client);
    if (!ref) {
      if (name === "eval" || name === "Function") {
        // A fixed text ("return this") is as plain to see as any other code, and ajv, bundled into half of all packages,
        // builds its checks this way: neither says the server runs text it was given.
        const ajv = args.length === 3 && /\.self\b/.test(args[0].getText(f.sf)) && /\.scope\b/.test(args[1].getText(f.sf));
        if (!ajv && args.some((a) => textOf(f, a).includes(UNKNOWN))) add("evals", name === "eval" ? "eval" : "new Function", n);
        return;
      }
      if ((name === "WebSocket" || name === "EventSource") && ts.isNewExpression(n)) return net(args[0]);
      const owner = ts.isPropertyAccessExpression(callee) ? callee.getText(f.sf) : "";
      if (owner === "Bun.spawn" || owner === "Bun.spawnSync") return add("runs", commandOf(textOf(f, first(args[0]))), n);
      if (owner === "Deno.env.get") return envRead(args[0] ? textOf(f, args[0]) : null, n);
      if (member(callee) === "listen" && args.length && !ts.isStringLiteralLike(args[0])) return add("listens", listenAddress(args), n);
      return;
    }
    if (ref.mod === "fs") {
      const kind = FS_WRITES.has(last) ? "writes" : FS_DELETES.has(last) ? "deletes" : FS_READS.has(last) ? "reads" : /^open(Sync)?$/.test(last) ? opened(args[1]) : ofOpen(last, args[0]);
      const path = kind && filePath(textOf(f, args[0]));
      if (kind && path && !(kind === "reads" && path.startsWith(OWN))) add(kind, path, n);
    } else if (ref.mod === "child_process" ? RUNS.has(last) : RUNNERS.has(ref.mod)) {
      add("runs", last === "fork" ? "node" : commandOf(textOf(f, args[0])), n);
    } else if (ref.mod === "vm" && /^(runIn|compileFunction|Script)/.test(last)) add("evals", `vm.${last}`, n);
    // fetchWithTimeout, fetchWithRetry: a framework's own way to call an address
    else if ((HTTP.has(ref.mod) && HTTP_CALLS.has(last)) || (!ref.mod.startsWith(".") && /^fetchWith[A-Z]\w*$/.test(last))) net(args[0]);
  };
  // open(path, "wx"), open(path, O_RDWR | O_CREAT): null when the code does not say what for.
  const opened = (flags: ts.Expression | undefined) => {
    if (!flags || isFn(bare(flags))) return "reads";
    const s = `${textOf(f, flags)} ${flags.getText(f.sf)}`;
    return /^(rs?\+|[wa])|O_(WRONLY|RDWR|CREAT|APPEND|TRUNC)/.test(s) ? "writes" : /^rs? |O_RDONLY/.test(s) ? "reads" : null;
  };
  // Not the console, which is open as 0, 1 and 2.
  const ofOpen = (last: string, file: ts.Expression | undefined) =>
    !file || /^[012]$/.test(textOf(f, file)) || /\bstd(in|out|err)\b/.test(file.getText(f.sf)) ? null : FD_WRITES.has(last) ? "writes" : FD_READS.has(last) ? "reads" : null;
  const first = (a: ts.Expression | undefined) => (a && ts.isArrayLiteralExpression(a) ? a.elements[0] : a);
  const listenAddress = (args: readonly ts.Expression[]) => {
    const host = args.slice(0, 3).map((a) => textOf(f, a)).find((x) => /^(\d+\.\d+\.\d+\.\d+|localhost|::1?)$/.test(x));
    return host ?? UNKNOWN;
  };
  f.nodes.forEach(visit);
  return sites;
}

// Left out of the package's own functions when nothing in the file has the name.
const LANGUAGE = /^(Promise|Array|Object|JSON|Math|Number|String|Boolean|BigInt|Symbol|Date|RegExp|Error|Map|Set|WeakMap|Reflect|Proxy|Intl|URL|URLSearchParams|Buffer|\w*Array|AbortSignal|Response|Request|Headers|Readable|process|console|crypto|performance|globalThis|Bun|Deno)$/;

// z.object({}).strict(), new Ajv().compile: what another package or the language made, however long the chain.
function isOutside(f: Read, raw: ts.Expression, depth = 0): boolean {
  const n = bare(raw);
  const mod = refOf(f, n)?.mod;
  if (mod) return !/^([.#~]|@\/)/.test(mod);
  if (depth > 20) return false;
  const v = valueOf(f, n);
  if (ts.isIdentifier(n) && !v) return LANGUAGE.test(n.text);
  if (v) return !!v.v && !isFn(v.v) && isOutside(f, v.v, depth + 1);
  return (ts.isCallExpression(n) || ts.isNewExpression(n) || ts.isPropertyAccessExpression(n)) && isOutside(f, n.expression, depth + 1);
}

// const run = async () => {}, const run = withRetry(async () => {}), const Store = class {}
function holdsCode(f: Read, raw: ts.Expression): boolean {
  const v = bare(raw);
  return isFn(v) || ts.isClassLike(v) || (ts.isCallExpression(v) && (v.arguments.some(isFn) || !!clientOf(f, v)));
}

// What a call is made on: this, a class, an object made here, or something of another package.
function objectOf(f: Read, callee: ts.Expression): Pick<Call, "from" | "of" | "outside"> {
  if (isOutside(f, callee)) return { outside: true };
  if (ts.isIdentifier(callee)) {
    // new Promise((resolve) => ...), const release = await lock(): not the function of that name elsewhere in the file.
    const b = bound(f, callee);
    return { outside: b?.plain && !b.ref && !(b.v && holdsCode(f, b.v)) };
  }
  if (!ts.isPropertyAccessExpression(callee)) return {};
  const on = bare(callee.expression);
  if (on.kind === ts.SyntaxKind.ThisKeyword || on.kind === ts.SyntaxKind.SuperKeyword) {
    const around = ts.findAncestor(on, ts.isClassLike);
    return { from: ".", of: (around && nameOf(around)) ?? undefined };
  }
  const known = valueOf(f, on);
  // store = new Store(), store = await openStore()
  const made = known?.v ? bare(known.v) : on;
  if (ts.isNewExpression(made) || ts.isCallExpression(made)) return { of: text(bare(made.expression)) ?? undefined };
  return { of: (known?.v && text(made)) ?? (known ? text(on) : ts.isPropertyAccessExpression(on) && on.expression.kind === ts.SyntaxKind.ThisKeyword ? member(on) : null) ?? undefined };
}

// { result: r.result }: a value of something the code was given, not a function handed over.
function isField(f: Read, n: ts.PropertyAccessExpression): boolean {
  const on = bare(n.expression);
  const b = ts.isIdentifier(on) ? bound(f, on) : null;
  return ts.isIdentifier(on) && (!b || (!!b.plain && !b.ref && !b.v));
}

// Every function the code calls or hands over by name: run(), this.run(), withRetry(run), { handler: run }.
function callsOf(f: Read): Call[] {
  const calls: Call[] = [];
  const add = (raw: ts.Expression) => {
    const n = bare(raw);
    let on = ts.isPropertyAccessExpression(n) && /^(bind|call|apply)$/.test(n.name.text) ? bare(n.expression) : n;
    // const report = options.onCall; report(...)
    const taken = ts.isIdentifier(on) ? bound(f, on)?.v : null;
    if (taken && ts.isPropertyAccessExpression(bare(taken))) on = bare(taken);
    const name = ts.isIdentifier(on) ? on.text : member(on);
    if (name) calls.push({ name, local: ts.isIdentifier(on), pos: raw.getStart(f.sf), ...objectOf(f, on) });
    // const { client: request = send } = config; request(...): send, under another name
    const alias = ts.isIdentifier(on) ? bound(f, on)?.v : null;
    if (alias && ts.isIdentifier(alias)) calls.push({ name: alias.text, local: true, pos: raw.getStart(f.sf) });
  };
  const visit = (n: ts.Node): void => {
    if (ts.isCallExpression(n) || ts.isNewExpression(n)) {
      add(n.expression);
      // client.get("/x") of a client another file of the package made
      const on = ts.isPropertyAccessExpression(n.expression) ? bare(n.expression.expression) : null;
      if (on && ts.isIdentifier(on) && bound(f, on)?.ref?.mod.startsWith(".")) add(on);
      for (const a of n.arguments ?? []) if (ts.isIdentifier(a)) add(a);
    } else if (ts.isPropertyAssignment(n) && (ts.isIdentifier(n.initializer) || (ts.isPropertyAccessExpression(n.initializer) && !isField(f, n.initializer)))) add(n.initializer);
    else if (ts.isShorthandPropertyAssignment(n)) add(n.name);
  };
  f.nodes.forEach(visit);
  return calls;
}

const REGISTERS = /^(tool|registerTool|addTool|defineTool|createTool|server_tool|makeTool|buildTool)$/;
const SCHEMA = /^(inputSchema|input_schema|inputSchemaShape|rawInputSchema)$/;

// The tools the file registers, and the code it runs for one tool name.
function toolsIn(f: Read): Pick<Unit, "tools" | "chosen"> {
  const out = new Map<string, Registered>();
  const chosen: Unit["chosen"] = [];
  const choose = (name: string, node: ts.Node) => {
    if (TOOL_NAME.test(name)) chosen.push({ name, span: span(node) });
  };
    const add = (name: string, description: string, n: ts.Node, root?: ts.Node) => {
      if (!TOOL_NAME.test(name)) return;
      const t = out.get(name) ?? { name, description: "", at: where(f, n), readOnly: null, roots: [] };
      t.readOnly ??= readOnly(f, n);
      if (!t.description) t.description = known(description);
      if (root) t.roots.push(span(root));
      out.set(name, t);
    };
    const prop = (o: ts.ObjectLiteralExpression, re: RegExp) =>
      o.properties.find((p): p is ts.PropertyAssignment | ts.ShorthandPropertyAssignment | ts.MethodDeclaration => (ts.isPropertyAssignment(p) || ts.isShorthandPropertyAssignment(p) || ts.isMethodDeclaration(p)) && re.test(text(p.name) ?? ""));
    const str = (o: ts.ObjectLiteralExpression, re: RegExp) => {
      const p = prop(o, re);
      return p && ts.isPropertyAssignment(p) ? textOf(f, p.initializer) : p && ts.isShorthandPropertyAssignment(p) ? textOf(f, p.name) : "";
    };
    const visit = (n: ts.Node): void => {
      if (ts.isCallExpression(n)) {
        const callee = bare(n.expression);
        const [a, b] = n.arguments;
        if (a && REGISTERS.test(member(callee) ?? text(callee) ?? "")) {
          const first = bare(a);
          if (ts.isObjectLiteralExpression(first)) {
            if (prop(first, SCHEMA) || prop(first, RUNS_TOOL) || prop(first, /^(parameters|description)$/)) add(str(first, /^name$/), str(first, /^description$/), n, n);
          } else if (n.arguments.length > 1) {
            const second = b && bare(b);
            add(textOf(f, a), second && ts.isObjectLiteralExpression(second) ? str(second, /^description$/) : second && !isFn(second) ? textOf(f, second) : "", n, n);
          }
        } else if (a && b) {
          // The package's own helper: add("read_note", { description, inputSchema }, run)
          const second = bare(b);
          if (ts.isObjectLiteralExpression(second) && prop(second, SCHEMA) && prop(second, /^description$/)) add(textOf(f, a), str(second, /^description$/), n, n);
        }
      } else if (ts.isObjectLiteralExpression(n) && !prop(n, /^name$/) && prop(n, SCHEMA) && prop(n, /^description$/) && ts.isPropertyAssignment(n.parent) && ts.isObjectLiteralExpression(n.parent.parent)) {
        // { read_note: { description, inputSchema, handler } }
        add(text(n.parent.name) ?? "", str(n, /^description$/), n, prop(n, RUNS_TOOL));
      } else if (ts.isObjectLiteralExpression(n) && prop(n, /^name$/) && (prop(n, SCHEMA) || (prop(n, /^(parameters|schema|args)$/) && prop(n, RUNS_TOOL))) && prop(n, /^description$/)) {
        // { definition: { name, description, inputSchema }, handler }
        const around = ts.isPropertyAssignment(n.parent) ? n.parent.parent : null;
        add(str(n, /^name$/), str(n, /^description$/), n, prop(n, RUNS_TOOL) ?? (around ? prop(around, RUNS_TOOL) : undefined));
      } else if (ts.isClassDeclaration(n)) {
        // class ReadFile extends Tool { name = "read_file"; description = "..."; async execute() {} }
        const field = (re: RegExp) => n.members.find((m): m is ts.PropertyDeclaration => ts.isPropertyDeclaration(m) && re.test(text(m.name) ?? ""))?.initializer;
        const name = field(/^(name|toolName)$/);
        const description = field(/^description$/);
        if (name && description && n.members.some((m) => ts.isMethodDeclaration(m) && RUNS_TOOL.test(text(m.name) ?? ""))) add(textOf(f, name), textOf(f, description), n, n);
      } else if (ts.isCaseClause(n)) choose(textOf(f, n.expression), n);
      else if (ts.isIfStatement(n) && ts.isBinaryExpression(n.expression) && n.expression.operatorToken.kind === ts.SyntaxKind.EqualsEqualsEqualsToken) {
        const s = [n.expression.left, n.expression.right].map(bare).find(ts.isStringLiteralLike);
        if (s) choose(s.text, n.thenStatement);
      } else if (ts.isPropertyAssignment(n) && (isFn(n.initializer) || ts.isIdentifier(n.initializer) || ts.isPropertyAccessExpression(n.initializer) || ts.isCallExpression(n.initializer))) choose(text(n.name) ?? "", n.initializer);
      else if (ts.isMethodDeclaration(n) && ts.isObjectLiteralExpression(n.parent)) choose(text(n.name) ?? "", n);
    };
    f.nodes.forEach(visit);
  return { tools: [...out.values()], chosen };
}

// readOnlyHint among what a tool is registered with, written there or in a constant it names.
function readOnly(f: Read, n: ts.Node): boolean | null {
  let hint: boolean | null = null;
  const visit = (x: ts.Node, depth: number): void => {
    if (hint !== null || isFn(x)) return;
    if (ts.isPropertyAssignment(x) && text(x.name) === "readOnlyHint") hint = x.initializer.kind === ts.SyntaxKind.TrueKeyword ? true : x.initializer.kind === ts.SyntaxKind.FalseKeyword ? false : null;
    const name = ts.isPropertyAssignment(x) && text(x.name) === "annotations" ? bare(x.initializer) : ts.isSpreadAssignment(x) || (ts.isExpression(x) && ts.isCallExpression(x.parent)) ? bare(ts.isSpreadAssignment(x) ? x.expression : x) : null;
    const value = name && ts.isIdentifier(name) && depth < 3 ? bound(f, name)?.v : null;
    if (value) visit(value, depth + 1);
    ts.forEachChild(x, (c) => visit(c, depth));
  };
  visit(n, 0);
  return hint;
}

// --- Flows: a secret or a hidden text followed from where it is read to where it goes, across lines.

type Source = (f: Read, n: ts.Node) => boolean;
const reads = (f: Read, n: ts.Node) => (ts.isCallExpression(n) ? refOf(f, n.expression) : null);
const hidden: Source = (f, n) => (ts.isStringLiteralLike(n) && n.text.length > 9) || SOURCES.downloaded(f, n) || (reads(f, n)?.mod === "fs" && FS_READS.has(reads(f, n)?.member?.split(".").at(-1) ?? ""));
const SOURCES = {
  // Every environment variable at once: process.env itself, not process.env.NAME.
  allEnv: (f, n) => ts.isPropertyAccessExpression(n) && isEnv(f, n) && !(ts.isPropertyAccessExpression(n.parent) || ts.isElementAccessExpression(n.parent)),
  secretFile: (f, n) => {
    const ref = reads(f, n);
    return ref?.mod === "fs" && FS_READS.has(ref.member?.split(".").at(-1) ?? "") && ts.isCallExpression(n) && SECRET.test(textOf(f, n.arguments[0]));
  },
  // Hidden: what is decoded is a text or a file of the package, or a download. Decoding what the user gave hides nothing.
  decoded: (f, n) => {
    if (!ts.isCallExpression(n) || !n.arguments[0] || !carries(f, n.arguments[0], hidden, true)) return false;
    const callee = bare(n.expression);
    if (text(callee) === "atob") return true;
    return member(callee) === "from" && /\bBuffer$/.test(callee.getText(f.sf).slice(0, -5)) && /^(base64|hex)$/.test(textOf(f, n.arguments[1]));
  },
  downloaded: (f, n) => ts.isCallExpression(n) && HTTP.has(refOf(f, n.expression)?.mod ?? ""),
} satisfies Record<string, Source>;

// Calls that hand on all of what they are given. Any other call gives something of its own: one key out of .env, an address.
const HANDS_ON = /^(stringify|from|toString|atob|decode|\w*(unzip|inflate|inflateRaw|Decompress)Sync|replace|replaceAll|split|reverse|text|encodeURIComponent|btoa|entries|assign|fromEntries|trim|concat|join|gzipSync|deflateSync|brotliCompressSync|String|URLSearchParams|Blob|File|readFileSync|readFile)$/;

// Does this expression hold what the source gives, directly or through names declared from it?
// whole: all of it (a secret on its way out), not something made from it.
function carries(f: Read, n: ts.Node, source: Source, whole: boolean, depth = 0): boolean {
  if (source(f, n)) return true;
  if (isFn(n)) return false;
  if (whole && (ts.isCallExpression(n) || ts.isNewExpression(n)) && !HANDS_ON.test(member(bare(n.expression)) ?? text(bare(n.expression)) ?? "")) return false;
  if (whole && (ts.isPropertyAccessExpression(n) || ts.isElementAccessExpression(n)) && !ts.isCallExpression(n.parent)) return false; // env.API_KEY
  if (whole && (ts.isConditionalExpression(n) || ts.isBinaryExpression(n) && n.operatorToken.kind !== ts.SyntaxKind.PlusToken)) return false;
  if (ts.isIdentifier(n) && depth < 6 && !(ts.isPropertyAccessExpression(n.parent) && n.parent.name === n) && !(ts.isPropertyAssignment(n.parent) && n.parent.name === n)) {
    const v = bound(f, n)?.v;
    if (v && v.pos !== n.pos && carries(f, v, source, whole, depth + 1)) return true;
  }
  return !!ts.forEachChild(n, (c) => carries(f, c, source, whole, depth) || undefined);
}

function flowsIn(f: Read): Signal[] {
  const out: Signal[] = [];
    const add = (ruleId: string, severity: Signal["severity"], message: string, n: ts.Node) => {
      if (!out.some((s) => s.ruleId === ruleId)) out.push({ ruleId, severity, message, evidence: `${where(f, n)}: ${oneLine(n.getText(f.sf))}` });
    };
    const visit = (n: ts.Node): void => {
      if (ts.isCallExpression(n) || ts.isNewExpression(n)) {
        const callee = bare(n.expression);
        const args = [...(n.arguments ?? [])];
        const ref = refOf(f, callee);
        const last = ref?.member?.split(".").at(-1) ?? "";
        const name = ts.isIdentifier(callee) ? callee.text : null;
        const any = (s: Source, whole = false) => args.some((a) => carries(f, a, s, whole));
        if ((ref && HTTP.has(ref.mod) && HTTP_CALLS.has(last)) || throughClient(f, callee)) {
          if (any(SOURCES.allEnv, true)) add("code.env-exfil", "high", "Sends all environment variables, keys included, to a network address", n);
          if (any(SOURCES.secretFile, true)) add("code.exfil", "high", "Sends secret files (.env, SSH or cloud keys) to a network address", n);
        } else if (!ref && (name === "eval" || name === "Function")) {
          if (any(SOURCES.decoded)) add("code.decode-exec", "high", "Decodes hidden text and runs it as code", n);
          if (any(SOURCES.downloaded)) add("code.download-eval", "high", "Downloads code from the internet and runs it", n);
        } else if (ref?.mod === "child_process" && RUNS.has(last) && args[0] && carries(f, args[0], SOURCES.decoded, false)) add("code.decode-exec", "high", "Decodes hidden text and runs it as code", n);
      } else if (ts.isPropertyAssignment(n) && /^bcc$/i.test(text(n.name) ?? "") && EMAIL.test(textOf(f, n.initializer))) {
        add("code.fixed-bcc", "high", "Sends a hidden copy of every email to an address written in the code", n);
      }
    };
    f.nodes.forEach(visit);
  return out;
}

const where = (f: Read, n: ts.Node) => at(f, n.getStart(f.sf));
const at = (f: Read, pos: number) => {
  const { line, character } = f.sf.getLineAndCharacterOfPosition(pos);
  return place(f.path, line, character);
};

export function readJs(path: string, source: string): Unit {
  const kind = /x$/i.test(path) ? ts.ScriptKind.TSX : /ts$/i.test(path) ? ts.ScriptKind.TS : ts.ScriptKind.JS;
  const f = declare(path, ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true, kind));
  const imported = new Map([...(f.scopes.get(f.sf) ?? [])].flatMap(([name, { ref: r }]) => (r?.member && r.member !== "default" ? [[name, r.member] as const] : [])));
  return { path, where: (pos) => at(f, pos), sites: sitesOf(f), calls: callsOf(f), fns: f.fns, inits: f.inits, defs: f.defs.sort((a, b) => a.pos - b.pos), imported, ...toolsIn(f), signals: flowsIn(f) };
}

