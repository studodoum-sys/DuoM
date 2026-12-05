import { readFileSync, existsSync } from "node:fs";
import { addJson, addToml, resolvePath, writeWithBackup } from "./files.mjs";

// Writes the planned entry into the client's config file. Returns the file path.
export function apply(info, p, client, meta = { item: info.name, version: info.version, client }) {
  const file = resolvePath(p.o.file.path);
  const text = existsSync(file) ? readFileSync(file, "utf8") : null;
  const next = p.o.file.format === "json" ? addJson(text, p.o.file.key, p.name, p.o.entry) : addToml(text, p.name, p.o.snippet);
  const entry = p.o.file.format === "json" ? { kind: "json", key: p.o.file.key, name: p.name } : { kind: "toml", name: p.name };
  writeWithBackup(file, next, meta, undefined, entry);
  return file;
}
