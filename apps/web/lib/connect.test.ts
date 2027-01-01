import { test } from "node:test";
import assert from "node:assert/strict";
import { diagnose, fixedText, meant, mend, readBroken, readError, type Cause } from "./connect.ts";

const ids = (c: Cause[]) => c.map((x) => x.id);
const wrap = (servers: object) => JSON.stringify({ mcpServers: servers });
const one = (server: Parameters<typeof mend>[1], more: Partial<Parameters<typeof mend>[2]> = {}) => mend("a", server, { system: "win32", problem: null, json: true, answer: null, ...more });

test("an error message is recognised by what it says, the exact one before the general one", () => {
  const is = (text: string, id: string, v?: string) => assert.deepEqual([readError(text)?.id, readError(text)?.v], [id, v], text);
  is("MCP error -32000: Connection closed", "closed");
  is("a: npx -y x - ✘ Failed to connect — CONNECTION_CLOSED: Connection closed", "closed");
  is("Server disconnected. For troubleshooting guidance, please visit our debugging documentation", "closed");
  is("Error: spawn npx ENOENT", "program", "npx");
  is("spawn C:\\Program Files\\nodejs\\npx.cmd ENOENT", "program", "npx");
  is("zsh: command not found: uvx", "program", "uvx");
  is("bash: uvx: command not found", "program", "uvx");
  is("'npx' is not recognized as an internal or external command", "program", "npx");
  is("npm error code E404\nnpm error 404  '@modelcontextprotocol/server-nope@*' is not in this registry.", "noPackage", "@modelcontextprotocol/server-nope");
  is("npm error code ETARGET\nnpm error notarget No matching version found for x-mcp@99.0.0.", "noVersion", "x-mcp@99.0.0");
  is("cause: Because there is no version of mcp-server-fetch==99.0.0 and you require mcp-server-fetch==99.0.0, we can conclude that", "noVersion", "mcp-server-fetch@99.0.0");
  is("cause: Because nope-mcp was not found in the package registry and you require nope-mcp, we can conclude that", "noPackage", "nope-mcp");
  is("MCP server \"one_arg\" connection timed out after 30000ms", "timeout");
  is("MCP error -32001: Request timed out", "timeout");
  is("HTTP 405: SSE error: Non-200 status code (405)", "address");
  is("MCP endpoint not found at https://mcp.context7.com. Check the URL in your MCP config.", "address");
  is("Error POSTing to endpoint (HTTP 401): Unauthorized", "login");
  is("connect ECONNREFUSED 127.0.0.1:9876", "refused");
  is("MCP config is not a valid JSON (line 1, column 98)", "json");
  is("Unexpected token 'S', \"Secure MCP\"... is not valid JSON", "stdout");
  is("Error: Cannot find module 'C:\\work\\build\\index.js'", "file", "C:\\work\\build\\index.js");
  // a first start that was cut off leaves half a package behind, and every later start fails on it
  is("Error: Cannot find module 'ajv'\nRequire stack:\n- C:\\Users\\me\\AppData\\Local\\npm-cache\\_npx\\a32\\node_modules\\ajv-formats\\dist\\limit.js", "half");
  is("Error [ERR_MODULE_NOT_FOUND]: Cannot find package 'zod' imported from /Users/me/.npm/_npx/a32/node_modules/x/index.js", "half");
  is("npx.ps1 cannot be loaded because running scripts is disabled on this system.", "policy");
  is("error: unknown option '-y'", "dash");
  is("You are using Node.js 16. npm warn EBADENGINE Unsupported engine", "node");
  // what two servers said on Node.js 12 and 16 (seen in Claude Code on 2027-01-01)
  is("C:\\npmc\\_npx\\98\\node_modules\\playwright-core\\lib\\utilsBundle.js:1565\n  duplicates[keyRaw] = (duplicates?.[keyRaw] || 0) + 1;\n\nSyntaxError: Unexpected token '.'\n    at wrapSafe (internal/modules/cjs/loader.js:915:16)", "node");
  is("SyntaxError: Unexpected token '??='", "node");
  is("Error [ERR_MODULE_NOT_FOUND]: Cannot find package 'fs' imported from C:\\npmc\\_npx\\a3\\node_modules\\@modelcontextprotocol\\server-filesystem\\dist\\index.js", "node");
  is("SyntaxError: The requested module 'util' does not provide an export named 'getSystemErrorMessage'", "node");
  is("SyntaxError: Unexpected token '.', \"...\" is not valid JSON", "stdout");
  is("SyntaxError: Unexpected token . in JSON at position 4", "json");
  assert.equal(readError("hello there"), null);
});

test("mistakes in the file itself are found and written right", () => {
  const read = (text: string) => {
    const r = readBroken(text);
    return [ids(r.causes), r.servers.map((s) => [s.name, ...(s.server.args ?? [])])];
  };
  const ok = '"command":"npx","args":["-y","x"]';
  assert.deepEqual(read(`{"mcpServers":{"a":{${ok}},}}`), [["comma"], [["a", "-y", "x"]]]);
  assert.deepEqual(read(`{ // mine\n"mcpServers":{"a":{${ok}}}}`), [["comma"], [["a", "-y", "x"]]]);
  assert.deepEqual(read(`{"mcpServers":{"a":{${ok}}\n"b":{${ok}}}}`), [["shape"], [["a", "-y", "x"], ["b", "-y", "x"]]]);
  assert.deepEqual(read(`{"mcpServers":{"a":{${ok}}}`), [["shape"], [["a", "-y", "x"]]]);
  assert.deepEqual(read(`{"mcpServers":{"a":{${ok}}}}\n{"mcpServers":{"b":{${ok}}}}`), [["shape"], [["a", "-y", "x"], ["b", "-y", "x"]]]);
  assert.deepEqual(read(`{“mcpServers”:{“a”:{${ok}}}}`), [["quotes"], [["a", "-y", "x"]]]);
  assert.deepEqual(read(String.raw`{"mcpServers":{"a":{"command":"npx","args":["f","C:\Users\me"]}}}`), [["slash"], [["a", "f", "C:\\Users\\me"]]]);
  // Valid JSON, and still wrong: \t and \n in it are a tab and a line break.
  assert.deepEqual(read(String.raw`{"mcpServers":{"a":{"command":"npx","args":["f","G:\test\new\"]}}}`), [["slash"], [["a", "f", "G:\\test\\new\\"]]]);
  assert.deepEqual(read('{"mcpServers":{"a":{"command":"npx","args":"-y x"}}}'), [["argsText"], [["a", "-y", "x"]]]);
});

test("a file without mistakes has none, whichever tool it is for", () => {
  for (const text of [wrap({ a: { command: "npx", args: ["-y", "x", "C:\\Users\\me"] } }), '{ // VS Code allows comments\n"servers":{"a":{"command":"npx","args":["-y","x"]},}}', '[mcp_servers.a]\ncommand = "npx"\nargs = ["-y", "x"]', "claude mcp add a -- npx -y x", '"a": {"command":"npx","args":["-y","x"]}']) {
    const r = readBroken(text);
    assert.deepEqual([ids(r.causes.filter((c) => c.sure)), r.servers.length, r.problem], [[], 1, null], text);
  }
});

test("an error message and a config in one paste are both read", () => {
  const r = readBroken(`MCP error -32000: Connection closed\n\n${wrap({ a: { command: "npx", args: ["-y", "x"] } })}`);
  assert.deepEqual([r.problem?.id, r.servers.map((s) => s.name)], ["closed", ["a"]]);
  assert.deepEqual([readBroken("spawn npx ENOENT").problem?.id, readBroken("spawn npx ENOENT").servers], ["program", []]);
  assert.deepEqual([readBroken("hello").problem, readBroken("hello").servers], [null, []]);
});

test("the list Claude Code prints is read, and says which servers work", () => {
  const r = readBroken(`Checking MCP server health…

ok: npx -y a-mcp - ✔ Connected
blank: npx -y b-mcp@2.6.0 <allowed_directory> - ✘ Failed to connect — CONNECTION_CLOSED: Connection closed
plugin:web:web: node C:\\x\\y.js - ✗ Failed to connect
claude.ai Linear: https://mcp.linear.app/sse (SSE) - ✘ Failed to connect — HTTP 404: SSE error: Non-200 status code (404)
figma: https://mcp.figma.com/mcp (HTTP) - ! Needs authentication`);
  assert.deepEqual(r.servers.map((s) => [s.name, s.server.url ?? s.server.command, r.states?.[s.name]?.id ?? "works"]), [["ok", "npx", "works"], ["blank", "npx", "closed"], ["plugin:web:web", "node", "closed"], ["claude.ai Linear", "https://mcp.linear.app/sse", "address"], ["figma", "https://mcp.figma.com/mcp", "login"]]);
  assert.deepEqual(r.servers[1].server.args, ["-y", "b-mcp@2.6.0", "<allowed_directory>"]);
});

test("what stops one server is found, and what can be written right is", () => {
  const blank = one({ command: "npx", args: ["-y", "@modelcontextprotocol/server-filesystem@2.6.0", "<allowed_directory>"] });
  assert.deepEqual(blank.causes, [{ id: "blank", server: "a", v: "<allowed_directory>", sure: true, fixed: false }]);
  for (const v of ["/path/to/your/files", "/Users/username/Desktop", "C:\\Users\\username\\Desktop", "YOUR_API_KEY", "your-token-here"]) assert.deepEqual(ids(one({ command: "npx", args: ["x", v] }).causes), ["blank"], v);
  for (const v of ["/Users/minji/Desktop", "--api-key", "path", "https://x.dev/mcp", "yours"]) assert.deepEqual(one({ command: "npx", args: ["x", v] }).causes, [], v);
  assert.deepEqual(one({ command: "npx -y x" }).server, { command: "npx", args: ["-y", "x"] });
  assert.deepEqual(one({ command: "C:\\Program Files\\nodejs\\npx.cmd", args: ["x"] }).causes, []);
  assert.deepEqual(one({ command: "npx", args: ["-y x"] }).server.args, ["-y", "x"]);
  assert.deepEqual(one({ command: "https://x.dev/mcp" }).server, { type: "http", url: "https://x.dev/mcp" });
  assert.deepEqual(one({ command: "docker", args: ["run", "-it", "--rm", "-e", "K", "mcp/x"] }).server.args, ["run", "-i", "--rm", "-e", "K", "mcp/x"]);
  assert.deepEqual(one({ command: "docker", args: ["run", "--rm", "mcp/x", "-t"] }).server.args, ["run", "-i", "--rm", "mcp/x", "-t"]);
  assert.deepEqual(one({ command: "docker", args: ["run", "-i", "--rm", "mcp/x"] }).causes, []);
  assert.deepEqual(ids(one({ command: "node", args: ["~/x/index.js"] }).causes), ["home"]);
  assert.deepEqual(one({ command: "npx", args: ["files", "~/Documents"] }).causes, []); // the server may read ~ itself
});

test("a guess is marked as one", () => {
  const sure = (r: ReturnType<typeof one>) => r.causes.map((c) => [c.id, c.sure]);
  assert.deepEqual(sure(one({ url: "https://x.dev/mcp" })), [["type", false]]);
  assert.deepEqual(one({ url: "https://x.dev/mcp" }).server, { type: "http", url: "https://x.dev/mcp" });
  assert.deepEqual(one({ url: "https://x.dev/mcp" }, { json: false }).causes, []);
  assert.deepEqual(one({ type: "sse", url: "https://x.dev/mcp" }).server, { type: "http", url: "https://x.dev/mcp" });
  assert.deepEqual(sure(one({ command: "npx", args: ["x"], env: { A_KEY: "" } })), [["empty", false]]);
  assert.deepEqual(sure(one({ command: "npx", args: ["x"], env: { A_KEY: "" } }, { answer: { needs: ["A_KEY"] } })), [["empty", true]]);
  assert.deepEqual(sure(one({ command: "npx", args: ["x"] }, { answer: { needs: ["A_KEY"] } })), [["empty", false]]); // it can be set in the system
  assert.deepEqual(sure(one({ command: "node", args: ["./x.js"] })), [["home", false]]);
  // cmd /c is only for tools that cannot start npx on Windows: current Claude Code can (tried with 2.1.358).
  const enoent = { problem: { id: "program" as const, v: "npx" } };
  assert.deepEqual(one({ command: "npx", args: ["-y", "x"] }, enoent).server, { command: "cmd", args: ["/c", "npx", "-y", "x"] });
  assert.deepEqual(one({ command: "npx", args: ["-y", "x"] }, { ...enoent, system: "darwin" }).causes, []);
});

test("DuoM's answer adds a package or version that does not exist, and an address that moved", () => {
  assert.deepEqual(one({ command: "npx", args: ["nope-mcp"] }, { answer: { gone: "package" } }).causes, [{ id: "noPackage", server: "a", v: "nope-mcp", sure: true, fixed: false }]);
  const old = one({ command: "npx", args: ["-y", "x-mcp@99.0.0"] }, { answer: { gone: "version" }, to: "x-mcp@1.2.0" });
  assert.deepEqual([old.causes, old.server.args], [[{ id: "noVersion", server: "a", v: "x-mcp@99.0.0", sure: true, fixed: true }], ["-y", "x-mcp@1.2.0"]]);
  assert.equal(one({ command: "npx", args: ["x-mcp@99.0.0"] }, { answer: { gone: "version" } }).causes[0].fixed, false);
  assert.deepEqual(one({ type: "sse", url: "https://mcp.linear.app/sse" }, { answer: { address: "url:mcp.linear.app/mcp" } }).server, { type: "http", url: "https://mcp.linear.app/mcp" });
  assert.deepEqual(one({ command: "npx", args: ["mcp-remote@1", "https://mcp.linear.app/sse"] }, { answer: { address: "url:mcp.linear.app/mcp" } }).server.args, ["mcp-remote@1", "https://mcp.linear.app/mcp"]);
});

test("the new text keeps the rest of the file, and is only the changed servers when the file is not to be replaced whole", () => {
  const after = (text: string) => {
    const r = readBroken(text);
    return fixedText(r, r.servers.map((s) => mend(s.name, s.server, { system: "win32", problem: null, json: r.json, answer: null }).server));
  };
  const bad = { command: "npx -y x", env: { KEY: "secret-1" } };
  const good = { command: "npx", args: ["-y", "x"], env: { KEY: "secret-1" } };
  assert.deepEqual(JSON.parse(after(JSON.stringify({ theme: "dark", mcpServers: { a: bad, b: { command: "uvx", args: ["y"] } } }))?.text ?? ""), { theme: "dark", mcpServers: { a: good, b: { command: "uvx", args: ["y"] } } });
  const mine = after(JSON.stringify({ projects: { "/p": { mcpServers: { a: bad } } }, mcpServers: { b: { command: "uvx", args: ["y"] } } }));
  assert.deepEqual([mine?.whole, JSON.parse(mine?.text ?? "")], [false, { mcpServers: { a: good } }]);
  const vs = after(`{ // keep me\n"servers":{"a":${JSON.stringify(bad)}}}`);
  assert.deepEqual([vs?.whole, JSON.parse(vs?.text ?? "")], [false, { servers: { a: good } }]);
  assert.equal(after(wrap({ a: { command: "npx", args: ["-y", "x"] } })), null);
  assert.equal(after('[mcp_servers.a]\ncommand = "npx -y x"'), null); // said in words
  assert.equal(after(`{"mcpServers":{"a":{"command":"npx","args":["x"]},}}`)?.whole, true);
});

test("the whole answer: read, checked with what it was meant to be, and written right", async () => {
  const checked = (answer: object | null, pin?: { key: string; spec: string }) => ({ name: "a", answer, pin });
  const pins: typeof fetch = async () => Response.json({ results: [{ state: "ok", pin: { version: "1.2.0", at: 1, newest: "1.2.0", newestAt: 1, why: "newest" } }] });
  const never: typeof fetch = async () => assert.fail("nothing to ask");

  // What is checked is the package, also when the whole command stands in one field.
  const glued = readBroken(wrap({ a: { command: "npx -y x-mcp" } }));
  assert.deepEqual(meant(glued)[0].server.args, ["-y", "x-mcp"]);
  const why = await diagnose(glued, [checked({})], "linux", never);
  assert.deepEqual([why.asked, ids(why.causes), why.fixed?.whole], [false, ["oneWord"], true]);
  // The changed lines are the ones a reader has to look at.
  assert.deepEqual(why.fixed?.changed.map((n) => why.fixed?.text.split("\n")[n].trim()), ['"command": "npx",', '"args": [', '"-y",', '"x-mcp"']);

  const old = readBroken(wrap({ a: { command: "npx", args: ["-y", "x-mcp@99.0.0"] } }));
  const found = await diagnose(old, [checked({ gone: "version" }, { key: "npm:x-mcp", spec: "x-mcp@99.0.0" })], "linux", pins);
  assert.deepEqual([ids(found.causes), found.causes[0].fixed, /x-mcp@1\.2\.0/.test(found.fixed?.text ?? "")], [["noVersion"], true, true]);

  // A list says which servers work: nothing is looked for in those.
  const list = await diagnose(readBroken("ok: npx x <folder> - ✔ Connected\nbad: npx y <folder> - ✘ Failed to connect"), [checked(null), checked(null)], "linux", never);
  assert.deepEqual([list.asked, list.causes.map((c) => c.server), list.fixed], [true, ["bad"], null]);
  // Only an error message: what it means, nothing else.
  assert.deepEqual(await diagnose(readBroken("spawn npx ENOENT"), [], "linux", never), { asked: true, problem: { id: "program", v: "npx" }, states: undefined, causes: [], fixed: null });
});
