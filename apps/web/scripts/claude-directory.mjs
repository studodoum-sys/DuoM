// Writes lib/claude-directory.json: the address of every remote connector in Claude's public list, and its listing's id.
//   node scripts/claude-directory.mjs     (from apps/web; reads one public page)
import { writeFileSync } from "node:fs";

const html = await (await fetch("https://claude.com/marketplace/plugins")).text();
// The page carries its list as JSON inside Next.js script chunks.
let data = "";
for (const m of html.matchAll(/self\.__next_f\.push\(\[1,("(?:[^"\\]|\\.)*")\]\)/g)) data += JSON.parse(m[1]);

const found = new Map();
for (let at = data.indexOf('{"_id":"'); at >= 0; at = data.indexOf('{"_id":"', at + 1)) {
  let depth = 0, quoted = false, end = at;
  for (; end < data.length; end++) {
    const c = data[end];
    if (quoted) {
      if (c === "\\") end++;
      else if (c === '"') quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === "{") depth++;
    else if (c === "}" && --depth === 0) break;
  }
  let o;
  try { o = JSON.parse(data.slice(at, end + 1)); } catch { continue; }
  const id = /^https:\/\/claude\.ai\/directory\/([0-9a-f-]{36})$/.exec(o.directoryUrl ?? "")?.[1];
  const u = URL.parse(o.serverUrl ?? "");
  if (id && u?.protocol === "https:" && o.worksWith?.includes("claude")) found.set(id, u);
}

// A query (?client=claude) is left out unless two connectors differ only by it. The other side is addressKey in lib/claude-app.ts.
const place = (u) => u.host + u.pathname.replace(/\/+$/, "");
const times = Map.groupBy(found.values(), place);
const rows = [...found].map(([id, u]) => [times.get(place(u)).length > 1 ? place(u) + u.search : place(u), id]).sort(([a], [b]) => (a < b ? -1 : 1));
if (rows.length < 1000) throw new Error(`only ${rows.length} connectors found: the page changed, so nothing was written`);
writeFileSync("lib/claude-directory.json", `${JSON.stringify(Object.fromEntries(rows), null, 0).replaceAll('","', '",\n"')}\n`);
console.log(`${rows.length} connectors, ${new Set(rows.map(([k]) => k)).size} addresses`);
