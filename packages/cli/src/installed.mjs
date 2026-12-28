// Which public package a program on this disk belongs to: one put there with npm install -g, uv tool, pipx or pip. Reads what
// the installer wrote next to it and runs nothing.
import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { basename, delimiter, dirname, isAbsolute, join } from "node:path";
import { base, identify } from "./mcp-config.mjs";

// The name comes from the disk and not from the config, so the privacy page told about it first, on December 28, 2026: from
// this day (January 5 in Korea) audit, fix and watch send the name and version like those in a config. Before it they are only shown.
export const SEND_FROM = Date.parse("2027-01-05T00:00:00+09:00");

// These start something else: what they start is the server, and it can be someone's own code.
const RUNNERS = /^(npx|npm|pnpm|pnpx|yarn|corepack|bunx?|deno|uvx?|pipx?|poetry|pdm|hatch|rye|docker|podman)$/;
const SCRIPT = /\.([cm]?[jt]sx?|py)$/i;

const read = (file) => (existsSync(file) ? readFileSync(file, "utf8") : "");
const list = (dir) => (existsSync(dir) ? readdirSync(dir) : []);
// Not \\server\share: a config from someone else's project could name their server, and Windows would sign in there.
const isFile = (file) => !/^[\\/]{2}/.test(file) && (statSync(file, { throwIfNoEntry: false })?.isFile() ?? false);

// As the system finds it: a full path, or the first on the PATH.
function locate(command, { env, platform }) {
  const ends = platform === "win32" && !/\.(exe|cmd|bat)$/i.test(command) ? [".exe", ".cmd", ".bat"] : [""];
  const dirs = isAbsolute(command) ? [""] : /[\\/]/.test(command) ? [] : (env.PATH ?? env.Path ?? "").split(delimiter).filter(isAbsolute);
  return dirs.flatMap((dir) => ends.map((end) => (dir ? join(dir, command) : command) + end)).find(isFile);
}

// The innermost node_modules folder counts. A linked work folder (npm link) is not in one once the link is followed.
function npmPackage(file) {
  const [, dir] = file.match(/^(.*[\\/]node_modules[\\/](?:@[^\\/]+[\\/])?[^\\/]+)[\\/]/) ?? [];
  const p = dir && JSON.parse(read(join(dir, "package.json")) || "{}");
  return p && !p.private ? { name: p.name, version: p.version, runner: "npx", at: "@" } : null;
}

// <environment>/bin/x or <environment>\Scripts\x.exe: the package in it that says it has a command called x.
function pythonPackage(file) {
  const root = dirname(dirname(file));
  const name = basename(file).replace(/\.exe$/i, "").toLowerCase();
  for (const lib of [join(root, "Lib"), ...list(join(root, "lib")).filter((d) => d.startsWith("python3")).map((d) => join(root, "lib", d))])
    for (const d of list(join(lib, "site-packages")).filter((d) => d.endsWith(".dist-info"))) {
      const at = (f) => join(lib, "site-packages", d, f);
      const commands = read(at("entry_points.txt")).split(/^\[/m).find((part) => part.startsWith("console_scripts]")) ?? "";
      if (!commands.split("\n").some((line) => line.includes("=") && line.split("=")[0].trim().toLowerCase() === name)) continue;
      if (existsSync(at("direct_url.json"))) return null; // installed from a folder, a file or a git address
      const [version, title] = ["Version", "Name"].map((k) => read(at("METADATA")).match(new RegExp(`^${k}: (.+?)\\r?$`, "m"))?.[1]);
      return { name: title, version, runner: "uvx", at: "==" };
    }
  return null;
}

// On Windows uv puts a copy in ~/.local/bin and writes down for which tool. Elsewhere it is a link, already followed.
// shortcut: pipx on Windows copies too, without a note, so its programs stay unknown there; add when people ask.
function uvCopy(file, { env, home }) {
  const tools = env.UV_TOOL_DIR || join(env.APPDATA ?? join(home, "AppData", "Roaming"), "uv", "tools");
  const plain = (s) => s.replace(/\\+/g, "/").replace(/'/g, '"').toLowerCase();
  const tool = list(tools).find((d) => plain(read(join(tools, d, "uv-receipt.toml"))).includes(plain(`"${file}"`)));
  return tool && join(tools, tool, "Scripts", basename(file));
}

/**
 * {name, version, key: as identify() gives it, check: the words to put after "duom check"} for a server that DuoM can't look up
 * by its config alone, or null.
 * shortcut: "python -m x" is not read, because x is a module and not a package's name; add when people ask.
 * @returns {{ name: string, version: string, key: string, check: string } | null}
 */
export function installedPackage(server, { home = homedir(), env = process.env, platform = process.platform } = {}) {
  try {
    let [command, ...args] = [server.command, ...(server.args ?? [])].map(String);
    if (base(command) === "cmd" && /^\/c$/i.test(args[0] ?? "")) [command, ...args] = args.slice(1);
    const node = base(command) === "node";
    let file = node ? args.find((a) => isAbsolute(a) && isFile(a)) : locate(command, { env, platform });
    if (!file || RUNNERS.test(base(command)) || args.some((a) => a !== file && SCRIPT.test(a))) return null;
    // The .cmd that npm and pnpm make on Windows names the script it starts.
    if (/\.cmd$/i.test(file)) file = join(dirname(file), read(file).match(/%(?:~dp0|dp0%)[\\/]([^"\r\n]*node_modules[^"\r\n]*)"/)?.[1] ?? "");
    file = realpathSync(file);
    const found = npmPackage(file) ?? pythonPackage((platform === "win32" && uvCopy(file, { env, home })) || file);
    // It is printed in a command to copy.
    if (!found || !/^(@[\w.~-]+\/)?\w[\w.~-]*$/.test(found.name) || !/^\d[\w.+-]*$/.test(found.version)) return null;
    const spec = `${found.name}${found.at}${found.version}`;
    const { key } = identify({ command: found.runner, args: [spec] });
    return { name: found.name, version: found.version, key, check: `${found.runner} ${spec}` };
  } catch {
    return null; // a file that can't be read: then it stays a program DuoM can't look up
  }
}
