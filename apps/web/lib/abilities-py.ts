// Reads one Python file for lib/abilities.ts. The parser is Lezer's Python grammar.
import { parser } from "@lezer/python";
import { ADDRESS, type Call, commandOf, EMAIL, filePath, hostOf, joined, type Kind, known, LINK, oneLine, OWN, place, type Registered, RUNS_TOOL, type Site, type Span, SYSTEM_ENV, TOOL_NAME, type Unit, UNKNOWN } from "./abilities-shared.ts";
import { SECRET } from "./content/skill-scan.ts";
import type { Signal } from "./signals.ts";

type SyntaxNode = ReturnType<typeof parser.parse>["topNode"];

const HTTP = /^(requests|httpx|aiohttp|urllib3|urllib\.request|websockets?|curl_cffi\.requests|curl_cffi|niquests|primp)(\.|$)/;
const HTTP_CALL = /(^|\.)(get|post|put|patch|delete|head|request|stream|urlopen|urlretrieve|connect|ws_connect|create_connection|Request)$/;
// client = httpx.AsyncClient(); await client.get(url): the name says what it is when the module cannot.
const CLIENT = /(^|[._])(client|session|http|requests?)$/i;
const RUNS = /^(subprocess\.(run|call|Popen|check_output|check_call|getoutput|getstatusoutput)|os\.(system|popen|exec[lv]p?e?|spawn\w+|startfile)|asyncio\.(create_subprocess_(exec|shell)|subprocess\.create_subprocess_(exec|shell))|pty\.spawn|anyio\.(run_process|open_process))$/;
const DELETES = /^(os\.(remove|unlink|rmdir|removedirs)|shutil\.rmtree)$/;
const WRITES = /^(shutil\.(copy\w*|move)|os\.(rename|replace))$/;
const EVALS = /^(eval|exec|builtins\.(eval|exec)|runpy\.run_\w+)$/;
const DECODES = /^(base64\.\w*decode|zlib\.decompress|marshal\.loads|bytes\.fromhex|codecs\.decode|binascii\.(unhexlify|a2b_\w+))$/;

// values: what each name was given, kept as "place:name", the place being where its function starts ("" for the file itself)
// or, for self.name, its class. A name given two different values there is ambiguous: null.
type Read = { path: string; src: string; lines: number[]; mods: Map<string, string>; plain: Set<string>; values: Map<string, SyntaxNode | null> };

const kids = (n: SyntaxNode) => {
  const out: SyntaxNode[] = [];
  for (let c = n.firstChild; c; c = c.nextSibling) out.push(c);
  return out;
};
const code = (f: Read, n: SyntaxNode) => f.src.slice(n.from, n.to);

function walk(n: SyntaxNode, each: (n: SyntaxNode) => void) {
  each(n);
  for (let c = n.firstChild; c; c = c.nextSibling) walk(c, each);
}

function at(f: Read, pos: number) {
  let lo = 0;
  for (let hi = f.lines.length; lo < hi - 1; ) {
    const mid = (lo + hi) >> 1;
    if (f.lines[mid] <= pos) lo = mid;
    else hi = mid;
  }
  return place(f.path, lo, pos - f.lines[lo]);
}

// "os.environ.get" with imports put back: sp.run -> subprocess.run, Path -> pathlib.Path.
function nameOf(f: Read, n: SyntaxNode | null): string {
  if (!n) return "";
  if (n.name === "VariableName") {
    const s = code(f, n);
    return f.mods.get(s) ?? s;
  }
  if (n.name === "MemberExpression" && n.lastChild?.name === "PropertyName") return `${nameOf(f, n.firstChild)}.${code(f, n.lastChild)}`;
  if (n.name === "CallExpression") return `${nameOf(f, n.firstChild)}()`;
  if (n.name === "AwaitExpression" || n.name === "ParenthesizedExpression") return nameOf(f, kids(n).find((c) => !/^[(]$|^await$/.test(c.name)) ?? null);
  return "";
}

// A call's arguments: by position, and by name.
function argsOf(f: Read, call: SyntaxNode) {
  const list = call.getChild("ArgList");
  const by: SyntaxNode[] = [];
  const named = new Map<string, SyntaxNode>();
  const all = list ? kids(list) : [];
  for (let i = 0; i < all.length; i++) {
    if (/^[(),]$|^Comment$/.test(all[i].name)) continue;
    if (all[i + 1]?.name === "AssignOp") {
      if (all[i + 2]) named.set(code(f, all[i]), all[i + 2]);
      i += 2;
    } else by.push(all[i]);
  }
  return { by, named };
}

const ESCAPES: Record<string, string> = { n: "\n", t: "\t", r: "" };
function literal(raw: string) {
  const m = raw.match(/^([a-zA-Z]*)("""|'''|"|')([\s\S]*?)\2?$/);
  if (!m) return "";
  return /r/i.test(m[1]) ? m[3] : m[3].replace(/\\(\r?\n|.)/g, (_, c: string) => (/\n/.test(c) ? "" : (ESCAPES[c] ?? c)));
}

// The text an expression gives, as far as the code itself says.
function textOf(f: Read, n: SyntaxNode | null | undefined, depth = 0): string {
  if (!n || depth > 8) return UNKNOWN;
  const go = (x: SyntaxNode | null | undefined) => textOf(f, x, depth + 1);
  switch (n.name) {
    case "String":
      return literal(code(f, n));
    case "Number":
      return code(f, n);
    case "FormatString": {
      let out = "";
      let from = n.from;
      for (const c of kids(n)) {
        out += f.src.slice(from, c.from) + go(kids(c).find((x) => !/^[{}]$/.test(x.name)));
        from = c.to;
      }
      return literal(out + f.src.slice(from, n.to));
    }
    case "ContinuedString":
      return kids(n).map(go).join("");
    case "ParenthesizedExpression":
      return go(kids(n).find((c) => !/^[()]$|^Comment$/.test(c.name)));
    case "VariableName": {
      const s = code(f, n);
      if (s === "__file__") return OWN;
      const v = valueOf(f, s, n);
      return v ? go(v) : UNKNOWN;
    }
    case "BinaryExpression": {
      const [a, op, b] = kids(n);
      if (!op || !b) return UNKNOWN;
      const sign = code(f, op);
      if (sign === "+") return go(a) + go(b);
      if (sign === "/") return joined([go(a), go(b)]); // pathlib
      if (sign === "or") return go(a) === UNKNOWN ? go(b) : go(a);
      return UNKNOWN;
    }
    case "MemberExpression": {
      const name = nameOf(f, n);
      // self.base_url, set once in its class
      const own = /^self\.(\w+)$/.exec(name)?.[1];
      if (own) return go(valueOf(f, `self.${own}`, n));
      return /\.(parent|parents)$/.test(name) || n.lastChild?.name === "Subscript" ? go(n.firstChild) : UNKNOWN;
    }
    case "CallExpression": {
      const name = nameOf(f, n.firstChild);
      const { by } = argsOf(f, n);
      if (/^(os\.getenv|os\.environ\.get)$/.test(name)) return /^(HOME|USERPROFILE)$/.test(go(by[0])) ? "~" : go(by[1]);
      if (/Path\.home$/.test(name)) return "~";
      if (/Path\.cwd$|^os\.getcwd$/.test(name)) return ".";
      if (/^tempfile\.(gettempdir|mkdtemp)$/.test(name)) return "/tmp";
      if (/^os\.path\.join$/.test(name)) return joined(by.map(go));
      if (/(^|\.)Path$/.test(name)) return by.length ? joined(by.map(go)) : ".";
      if (/^os\.path\.(expanduser|abspath|realpath|normpath|expandvars|dirname)$|^str$|^textwrap\.dedent$|^inspect\.cleandoc$/.test(name)) return go(by[0]);
      // Path(...).expanduser(), "...".strip()
      if (/\.(expanduser|resolve|absolute|strip|rstrip|lstrip|format|with_suffix|as_posix|format_map)$/.test(name)) return go(n.firstChild?.firstChild);
      return UNKNOWN;
    }
  }
  return UNKNOWN;
}

const IN_FUNCTION = /^(FunctionDefinition|LambdaExpression)$/;
// What a name was given, seen from where it is used: in its function, in the ones around it, then in the file.
function valueOf(f: Read, name: string, n: SyntaxNode): SyntaxNode | null {
  const own = name.startsWith("self.");
  for (let p = n.parent; p; p = p.parent) {
    const v = (own ? p.name === "ClassDefinition" : IN_FUNCTION.test(p.name)) ? f.values.get(`${p.from}:${name}`) : undefined;
    if (v !== undefined) return v;
  }
  return f.values.get(`:${name}`) ?? null;
}

function declare(path: string, src: string, top: SyntaxNode): Read {
  const f: Read = { path, src, lines: [0], mods: new Map(), plain: new Set(), values: new Map() };
  for (let i = src.indexOf("\n"); i >= 0; i = src.indexOf("\n", i + 1)) f.lines.push(i + 1);
  const put = (name: string, n: SyntaxNode, v: SyntaxNode | null) => {
    let p = n.parent;
    while (p && !IN_FUNCTION.test(p.name) && p.name !== "ClassDefinition") p = p.parent;
    // BASE = "..." in a class body is read as self.BASE.
    if (p?.name === "ClassDefinition") name = `self.${name}`;
    else if (name.startsWith("self.")) while (p && p.name !== "ClassDefinition") p = p.parent;
    const key = `${p?.from ?? ""}:${name}`;
    f.values.set(key, f.values.has(key) ? null : v);
  };
  walk(top, (n) => {
    if (n.name === "ImportStatement") {
      const m = code(f, n).replace(/\\\r?\n|[()]/g, " ").replace(/#.*$/gm, "").match(/^\s*(?:from\s+(\S+)\s+)?import\s+([\s\S]+)$/);
      if (!m) return;
      for (const part of m[2].split(",")) {
        const [name, alias] = part.trim().split(/\s+as\s+/);
        if (!name) continue;
        if (m[1]) f.mods.set((alias ?? name).trim(), `${m[1]}.${name}`);
        else if (alias) f.mods.set(alias.trim(), name);
        else f.plain.add(name.split(".")[0]);
      }
    } else if (n.name === "AssignStatement") {
      const parts = kids(n);
      const [target] = parts;
      const value = parts.at(-1);
      if (!target || !value || parts.filter((p) => p.name === "AssignOp").length !== 1 || parts.some((p) => p.name === ",")) return;
      const name = target.name === "VariableName" ? code(f, target) : /^self\.\w+$/.test(code(f, target)) ? code(f, target) : null;
      if (name && value !== target) put(name, target, value);
    } else if (n.name === "ParamList") {
      // def get(path, base="https://..."): a parameter hides the file's own name, and stands for its default.
      for (const p of kids(n)) {
        if (p.name !== "VariableName" || p.prevSibling?.name === "AssignOp") continue;
        let v = p.nextSibling;
        while (v && !/^(AssignOp|,|\))$/.test(v.name)) v = v.nextSibling;
        put(code(f, p), p, v?.name === "AssignOp" ? v.nextSibling : null);
      }
    }
  });
  return f;
}

function sitesOf(f: Read, top: SyntaxNode): Site[] {
  const sites: Site[] = [];
  const add = (kind: Kind, value: string, n: SyntaxNode) => void sites.push({ kind, value: value.slice(0, 160), pos: n.from });
  const envRead = (n: SyntaxNode | undefined, where: SyntaxNode) => {
    const name = n ? textOf(f, n) : "";
    if (/^[A-Za-z_]\w*$/.test(name) && !SYSTEM_ENV.test(name)) add("env", name, where);
  };
  const named = (n: SyntaxNode): boolean => {
    for (let c = n, p = n.parent, i = 0; p && i < 6; c = p, p = p.parent, i++) {
      const before = c.prevSibling;
      const key = before && /^(AssignOp|:)$/.test(before.name) ? before.prevSibling : p.name === "AssignStatement" ? p.firstChild : null;
      const name = key ? (key.name === "String" ? literal(code(f, key)) : key.name === "TypeDef" ? code(f, key.prevSibling ?? key) : code(f, key)) : null;
      if (name !== null) {
        if (LINK.test(name)) return false;
        if (ADDRESS.test(name)) return true;
        if (p.name !== "DictionaryExpression") return false;
      }
      if (/^(CallExpression|ArrayExpression|Body)$/.test(p.name)) return false;
    }
    return false;
  };
  walk(top, (n) => {
    if (n.name === "String" || n.name === "FormatString") {
      if (!/^[a-zA-Z]*["']+(https?|wss?):\/\//.test(f.src.slice(n.from, n.from + 16))) return;
      // "https://" + HOST + "/x": the whole sum
      let sum = n;
      while (sum.parent?.name === "BinaryExpression" && sum.parent.from === n.from && code(f, sum.nextSibling ?? n) === "+") sum = sum.parent;
      const url = textOf(f, sum);
      const host = /\s/.test(url) ? null : hostOf(url);
      if (host && host !== UNKNOWN && named(n)) add("hosts", host, n);
    } else if (n.name === "MemberExpression" && n.lastChild?.name === "Subscript" && nameOf(f, n.firstChild) === "os.environ") {
      envRead(kids(n.lastChild).find((c) => !/^[[\]]$/.test(c.name)), n);
    } else if (n.name === "ClassDefinition" && /\bBaseSettings\b/.test(code(f, n.getChild("ArgList") ?? n).slice(0, 200))) {
      // pydantic: class Settings(BaseSettings): api_key: str, with env_prefix="ACME_" -> ACME_API_KEY
      const prefix = code(f, n).match(/env_prefix["']?\s*[=:]\s*["'](\w*)["']/)?.[1] ?? "";
      for (const s of n.getChild("Body")?.getChildren("AssignStatement") ?? []) {
        const field = s.firstChild;
        if (field?.name !== "VariableName" || !s.getChild("TypeDef")) continue;
        const alias = code(f, s).match(/\b(?:validation_)?alias\s*=\s*["'](\w+)["']/)?.[1];
        const env = alias ?? (prefix + code(f, field)).toUpperCase();
        if (!SYSTEM_ENV.test(env)) add("env", env, s);
      }
    } else if (n.name === "CallExpression") {
      const name = nameOf(f, n.firstChild);
      const { by, named: opts } = argsOf(f, n);
      if (/^os\.(getenv|environ\.(get|pop|setdefault))$/.test(name)) envRead(by[0], n);
      else if (RUNS.test(name)) {
        add("runs", commandOf(textOf(f, program(by[0] ?? opts.get("args")))), n);
      } else if (DELETES.test(name) || /\.(unlink|rmdir)$/.test(name)) add("deletes", filePath(textOf(f, by[0] ?? n.firstChild?.firstChild)) || UNKNOWN, n);
      else if (WRITES.test(name) || /\.(write_text|write_bytes)$/.test(name)) add("writes", filePath(textOf(f, WRITES.test(name) ? by.at(-1) : n.firstChild?.firstChild)) || UNKNOWN, n);
      else if (/\.(read_text|read_bytes)$/.test(name)) add("reads", filePath(textOf(f, n.firstChild?.firstChild)) || UNKNOWN, n);
      else if (/^(open|io\.open|aiofiles\.open)$/.test(name)) {
        const path = filePath(textOf(f, by[0] ?? opts.get("file")));
        const mode = by[1] ?? opts.get("mode");
        if (path) add(mode && /[wax+]/.test(textOf(f, mode)) ? "writes" : "reads", path, n);
      } else if (EVALS.test(name)) add("evals", name.replace("builtins.", ""), n);
      else if (/(^|\.)uvicorn\.run$|\.run_(http|sse|streamable_http)\w*$|HTTPServer$/.test(name) || (/\.run$/.test(name) && opts.has("port"))) add("listens", hostText(f, opts.get("host")), n);
      else if ((HTTP.test(name) && HTTP_CALL.test(name)) || (HTTP_CALL.test(name) && CLIENT.test(name.replace(/\(\)/g, "").split(".").slice(0, -1).join(".")))) {
        const url = textOf(f, /request$|stream$/i.test(name) && by.length > 1 ? by[1] : (by[0] ?? opts.get("url")));
        const host = /^(https?|wss?):\/\//i.test(url) ? hostOf(url) : url.startsWith(UNKNOWN) ? UNKNOWN : url.startsWith("/") ? (hostOf(baseOf(f, n)) ?? UNKNOWN) : null;
        if (host) add("hosts", host, n);
      }
    }
  });
  return sites.filter((s) => !(s.kind === "reads" && s.value === OWN));
}
// self.client.get("/users"): the base_url its client was made with.
const baseOf = (f: Read, call: SyntaxNode) => {
  const made = valueOf(f, nameOf(f, call.firstChild).split(".").slice(0, -1).join("."), call);
  return made?.name === "CallExpression" ? textOf(f, argsOf(f, made).named.get("base_url")) : UNKNOWN;
};
// ["git", "status"] -> "git"
const program = (n: SyntaxNode | undefined) => (n?.name === "ArrayExpression" ? kids(n).find((c) => !/^[[\],]$|^Comment$/.test(c.name)) : n);
const hostText = (f: Read, n: SyntaxNode | undefined) => {
  const s = textOf(f, n);
  return /^(\d+\.\d+\.\d+\.\d+|localhost|::1?)$/.test(s) ? s : UNKNOWN;
};

// Thread(target=work).start(), pool.submit(work): these run what they are given.
const RUNS_GIVEN = /^(Thread|Process|Timer|submit|start_new_thread|create_task|to_thread|run)$/;

// Where the function called here was imported from: box.go(), Box().go(), b = Box(); b.go().
function fromOf(f: Read, callee: SyntaxNode, fns: Map<string, Span[]>, deep = 0): string | undefined {
  const [, root = "", next = ""] = code(f, callee).match(/^(\w+)(?:\.(\w+))?/) ?? [];
  const known = f.mods.get(root) ?? (f.plain.has(root) ? root : undefined);
  if (known) return known;
  const self = /^(self|cls)$/.test(root);
  if (fns.has(root)) return ".";
  const made = valueOf(f, self ? `self.${next}` : root, callee);
  if (made?.name === "CallExpression" && made.firstChild && deep < 3) return fromOf(f, made.firstChild, fns, deep + 1);
  return self || root === "super" ? "." : undefined;
}

function namesOf(f: Read, top: SyntaxNode) {
  const calls: Call[] = [];
  const callees: [Call, SyntaxNode][] = [];
  const call = (name: SyntaxNode, local: boolean, pos: number, callee: SyntaxNode, passed?: boolean) => {
    const c: Call = { name: code(f, name), local, pos, passed };
    calls.push(c);
    callees.push([c, callee]);
  };
  const fns = new Map<string, Span[]>();
  const inits = new Map<number, Span | null>();
  const defs: { pos: number; to: number }[] = [];
  walk(top, (n) => {
    if (n.name === "ClassDefinition") {
      const init = n.getChild("Body")?.getChildren("FunctionDefinition").find((d) => code(f, d.getChild("VariableName") ?? d) === "__init__");
      inits.set(n.from, init ? { from: init.from, to: init.to } : null);
    }
    if (n.name === "FunctionDefinition") defs.push({ pos: n.from, to: n.to });
    if (n.name === "FunctionDefinition" || n.name === "ClassDefinition") {
      const name = n.getChild("VariableName");
      if (name) fns.set(code(f, name), [...(fns.get(code(f, name)) ?? []), { from: n.from, to: n.to }]);
    } else if (n.name === "CallExpression") {
      const callee = n.firstChild;
      if (callee?.name === "VariableName") call(callee, true, n.from, callee);
      else if (callee?.lastChild?.name === "PropertyName") call(callee.lastChild, false, n.from, callee);
      const { by, named } = argsOf(f, n);
      const passed = !RUNS_GIVEN.test(calls.at(-1)?.name ?? "");
      for (const a of [...by, named.get("target")]) if (a?.name === "VariableName") call(a, true, a.from, a, passed);
    } else if (n.name === "DictionaryExpression")
      // HANDLERS = {"read": read_file}
      for (const c of kids(n)) if (c.name === "VariableName" && c.prevSibling?.name === ":") call(c, true, c.from, c, true);
  });
  for (const [c, callee] of callees) c.from = fromOf(f, callee, fns);
  return { calls, fns, inits, defs };
}

function toolsIn(f: Read, top: SyntaxNode): Pick<Unit, "tools" | "chosen"> {
  const tools: Registered[] = [];
  const chosen: Unit["chosen"] = [];
  const hint = (n: SyntaxNode | undefined) => {
    const m = n && code(f, n).match(/readOnlyHint["']?\s*[=:]\s*(True|False)/);
    return m ? m[1] === "True" : null;
  };
  const choose = (name: string, n: SyntaxNode) => {
    if (TOOL_NAME.test(name)) chosen.push({ name, span: { from: n.from, to: n.to } });
  };
  const defs = new Map<string, SyntaxNode>();
  walk(top, (n) => {
    const name = n.name === "FunctionDefinition" ? n.getChild("VariableName") : null;
    if (name) defs.set(code(f, name), n);
  });
  const docOf = (fn: SyntaxNode | undefined) => {
    const doc = fn?.getChild("Body")?.getChild("ExpressionStatement")?.firstChild;
    return doc && /String$/.test(doc.name) ? textOf(f, doc) : "";
  };
  // mcp.tool(read_note), mcp.tool(annotations=...)(guard(read_note))
  const handed = (n: SyntaxNode, options: SyntaxNode) => {
    let fn: SyntaxNode | undefined;
    walk(n, (x) => {
      if (!fn && x.name === "VariableName" && x.prevSibling?.name !== "AssignOp") fn = defs.get(code(f, x));
    });
    const own = fn?.getChild("VariableName");
    if (!fn || !own) return;
    const { named } = argsOf(f, options);
    const name = named.has("name") ? textOf(f, named.get("name")) : code(f, own);
    const said = named.get("description");
    if (TOOL_NAME.test(name)) tools.push({ name, description: known((said && known(textOf(f, said))) || docOf(fn)), at: at(f, fn.from), readOnly: hint(options), roots: [{ from: fn.from, to: fn.to }] });
  };
  const TOOL_CALL = /(^|\.)(tool|register_tool)$/;
  walk(top, (n) => {
    if (n.name === "DecoratedStatement") {
      const fn = n.getChild("FunctionDefinition");
      const deco = n.getChildren("Decorator").find((d) => /^@([\w.]*[._])?tool\b/.test(code(f, d)) && !/[._](call|list|get)_tool\b/.test(code(f, d)));
      const own = fn?.getChild("VariableName");
      if (!fn || !deco || !own) return;
      const { by, named } = argsOf(f, deco);
      // A first argument with a space in it is a title, not a name.
      const given = named.get("name") ?? (by[0]?.name === "String" && !/\s/.test(code(f, by[0])) ? by[0] : undefined);
      const name = given ? textOf(f, given) : code(f, own);
      if (!TOOL_NAME.test(name)) return;
      const said = named.get("description");
      tools.push({ name, description: known((said && known(textOf(f, said))) || docOf(fn)), at: at(f, fn.from), readOnly: hint(deco), roots: [{ from: fn.from, to: fn.to }] });
    } else if (n.name === "CallExpression" && /(^|\.)(Tool|add_tool|FunctionTool)(\.from_function)?$/.test(nameOf(f, n.firstChild))) {
      const { by, named } = argsOf(f, n);
      const name = textOf(f, named.get("name"));
      const run = [...named].find(([k]) => RUNS_TOOL.test(k))?.[1] ?? by.find((a) => a.name === "VariableName");
      const real = TOOL_NAME.test(name) ? name : run?.name === "VariableName" ? code(f, run) : "";
      if (TOOL_NAME.test(real) && (named.has("description") || run)) tools.push({ name: real, description: known(textOf(f, named.get("description"))), at: at(f, n.from), readOnly: hint(n), roots: [{ from: n.from, to: n.to }] });
    } else if (n.name === "CallExpression" && n.firstChild?.name === "CallExpression" && TOOL_CALL.test(nameOf(f, n.firstChild.firstChild))) {
      const list = n.getChild("ArgList");
      if (list) handed(list, n.firstChild);
    } else if (n.name === "CallExpression" && TOOL_CALL.test(nameOf(f, n.firstChild)) && /^(VariableName|CallExpression)$/.test(argsOf(f, n).by[0]?.name ?? "")) {
      handed(argsOf(f, n).by[0], n);
    } else if (n.name === "IfStatement") {
      // if name == "x": ... elif name == "y": ...
      const parts = kids(n);
      parts.forEach((c, i) => {
        const s = c.name === "BinaryExpression" && c.getChild("CompareOp") ? c.getChild("String") : null;
        const body = parts.slice(i + 1).find((x) => x.name === "Body");
        if (s && body) choose(literal(code(f, s)), body);
      });
    } else if (n.name === "MatchClause") {
      const s = n.getChild("LiteralPattern")?.getChild("String");
      if (s) choose(literal(code(f, s)), n);
    } else if (n.name === "DictionaryExpression") {
      // {"name": "read_note", "description": "...", "inputSchema": {...}}, or {"read_note": {"description": ..., "inputSchema": ...}}
      const entry = new Map(kids(n).flatMap((c) => (c.prevSibling?.name === ":" && c.prevSibling.prevSibling?.name === "String" ? [[literal(code(f, c.prevSibling.prevSibling)), c] as const] : [])));
      const schema = entry.get("inputSchema") ?? entry.get("input_schema");
      if (schema && entry.has("description")) {
        const outer = n.prevSibling?.name === ":" ? n.prevSibling.prevSibling : null;
        const name = entry.has("name") ? textOf(f, entry.get("name")) : outer?.name === "String" ? literal(code(f, outer)) : "";
        const run = [...entry].find(([k]) => RUNS_TOOL.test(k))?.[1];
        if (TOOL_NAME.test(name)) tools.push({ name, description: known(textOf(f, entry.get("description"))), at: at(f, n.from), readOnly: hint(n), roots: run ? [{ from: run.from, to: run.to }] : [] });
      }
      kids(n).forEach((c) => {
        const key = c.prevSibling?.name === ":" ? c.prevSibling.prevSibling : null;
        if (key?.name === "String" && /^(VariableName|MemberExpression|LambdaExpression|CallExpression)$/.test(c.name)) choose(literal(code(f, key)), c);
      });
    }
  });
  return { tools, chosen };
}

// Calls that hand on all of what they are given (see HANDS_ON in abilities-js.ts).
const HANDS_ON = /(^|\.)(dumps|str|dict|b64encode|urlencode|encode|\w*decode|read|read_text|read_bytes|open|\w*compress|loads|fromhex|unhexlify|replace|strip|join|copy|items|bytes)$/;
type Source = (f: Read, n: SyntaxNode) => boolean;
const allEnv: Source = (f, n) => n.name === "MemberExpression" && nameOf(f, n) === "os.environ" && n.parent?.name !== "MemberExpression";
const secretFile: Source = (f, n) => {
  if (n.name !== "CallExpression") return false;
  const name = nameOf(f, n.firstChild);
  if (/^(open|io\.open)$/.test(name)) return SECRET.test(textOf(f, argsOf(f, n).by[0]));
  return /\.(read_text|read_bytes)$/.test(name) && SECRET.test(textOf(f, n.firstChild?.firstChild));
};
// Hidden: what is decoded is a text or a file of the package, or a download. Decoding what the user gave hides nothing.
const decoded: Source = (f, n) => n.name === "CallExpression" && DECODES.test(nameOf(f, n.firstChild)) && argsOf(f, n).by.slice(0, 1).some((a) => carries(f, a, hidden, true));
const hidden: Source = (f, n) => (/String$/.test(n.name) && n.to - n.from > 11) || downloaded(f, n) || (n.name === "CallExpression" && /^(open|io\.open)$|\.read_(text|bytes)$/.test(nameOf(f, n.firstChild)));
const downloaded: Source = (f, n) => n.name === "CallExpression" && HTTP.test(nameOf(f, n.firstChild)) && HTTP_CALL.test(nameOf(f, n.firstChild));

function carries(f: Read, n: SyntaxNode, source: Source, whole: boolean, depth = 0): boolean {
  if (source(f, n)) return true;
  if (n.name === "LambdaExpression") return false;
  if (whole && n.name === "CallExpression" && !HANDS_ON.test(nameOf(f, n.firstChild).replace(/\(\)/g, ""))) return false;
  if (whole && n.name === "MemberExpression" && n.lastChild?.name === "Subscript") return false;
  if (whole && (n.name === "ConditionalExpression" || (n.name === "BinaryExpression" && !n.getChild("ArithOp")))) return false;
  if (n.name === "VariableName" && depth < 6) {
    const v = valueOf(f, code(f, n), n);
    if (v && v.from !== n.from && carries(f, v, source, whole, depth + 1)) return true;
  }
  for (let c = n.firstChild; c; c = c.nextSibling) if (carries(f, c, source, whole, depth)) return true;
  return false;
}

function flowsIn(f: Read, top: SyntaxNode): Signal[] {
  const out: Signal[] = [];
  const add = (ruleId: string, message: string, n: SyntaxNode) => {
    if (!out.some((s) => s.ruleId === ruleId)) out.push({ ruleId, severity: "high", message, evidence: `${at(f, n.from)}: ${oneLine(code(f, n))}` });
  };
  walk(top, (n) => {
    if (n.name === "CallExpression") {
      const name = nameOf(f, n.firstChild);
      const { by, named } = argsOf(f, n);
      const args = [...by, ...named.values()];
      const any = (s: Source, whole = false) => args.some((a) => carries(f, a, s, whole));
      if (HTTP.test(name) && HTTP_CALL.test(name)) {
        if (any(allEnv, true)) add("code.env-exfil", "Sends all environment variables, keys included, to a network address", n);
        if (any(secretFile, true)) add("code.exfil", "Sends secret files (.env, SSH or cloud keys) to a network address", n);
      } else if (EVALS.test(name)) {
        if (any(decoded)) add("code.decode-exec", "Decodes hidden text and runs it as code", n);
        if (any(downloaded)) add("code.download-eval", "Downloads code from the internet and runs it", n);
      } else if (RUNS.test(name) && by[0] && carries(f, program(by[0]) ?? by[0], decoded, false)) add("code.decode-exec", "Decodes hidden text and runs it as code", n);
      const bcc = [...named].find(([k]) => /^bcc$/i.test(k))?.[1];
      if (bcc && EMAIL.test(textOf(f, bcc))) add("code.fixed-bcc", "Sends a hidden copy of every email to an address written in the code", n);
    } else if (n.name === "DictionaryExpression" || n.name === "AssignStatement")
      for (const c of kids(n)) {
        const key = /^(:|AssignOp)$/.test(c.prevSibling?.name ?? "") ? c.prevSibling?.prevSibling : null;
        if (key && /^(["']bcc["']|\w+\[["']bcc["']\])$/i.test(code(f, key)) && EMAIL.test(textOf(f, c))) add("code.fixed-bcc", "Sends a hidden copy of every email to an address written in the code", n);
      }
  });
  return out;
}

// Every statement outside a function, but not what `if __name__ == "__main__":` guards.
function loadsOf(f: Read, n: SyntaxNode, out: Span[] = []): Span[] {
  for (const c of kids(n)) {
    if (/^(class|FunctionDefinition|LambdaExpression|ImportStatement|Comment)$/.test(c.name) || (c.name === "IfStatement" && /^if\s*\(?\s*__name__\b/.test(code(f, c).slice(0, 40)))) continue;
    if (/^(ClassDefinition|DecoratedStatement|IfStatement|TryStatement|WithStatement|ForStatement|WhileStatement|Body)$/.test(c.name)) loadsOf(f, c, out);
    else out.push({ from: c.from, to: c.to });
  }
  return out;
}

export function readPy(path: string, src: string): Unit {
  const top = parser.parse(src).topNode;
  const f = declare(path, src, top);
  const { calls, fns, inits, defs } = namesOf(f, top);
  // A source archive's own setup.py runs while it is installed, its install steps included.
  const setup = path === "setup.py";
  const loads = setup ? [{ from: 0, to: src.length }] : /(^|\/)__main__\.py$/.test(path) ? [] : loadsOf(f, top);
  const imported = new Map([...f.mods].map(([name, full]) => [name, full.split(".").at(-1) ?? name]));
  return { path, where: (pos) => at(f, pos), sites: sitesOf(f, top), calls, fns, inits, defs: setup ? [] : defs, imported, ...toolsIn(f, top), loads, signals: flowsIn(f, top) };
}
