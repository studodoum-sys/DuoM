// This field also accepts commands and configs. Search by a single identifier,
// then narrow multi-word names locally so extra arguments stay in the browser.
export function catalogQuery(input: string): string {
  const name = input.trim();
  if (name.length < 2 || name.length > 214 || /[\r\n\t]/.test(input)) return "";
  if (/^(?:npx|npm|pnpm|bunx?|yarn|uvx?|pipx?|docker|claude|codex|node|python\d*|cmd|powershell|bearer|authorization) /i.test(name)) return "";
  if (/^(?:gh[pousr]_|github_pat_|sk-|xox[baprs]-|glpat-|AKIA|eyJ)/i.test(name)) return "";
  const [first, ...rest] = name.split(/ +/);
  if (first.length < 2 || rest.some((term) => !/^[\p{L}\p{N}]+$/u.test(term))) return "";
  return /^(?:@?[\p{L}\p{N}][\p{L}\p{N}._-]*\/)?[\p{L}\p{N}][\p{L}\p{N}._-]*$/u.test(first) ? first : "";
}

export function matchesName(input: string, hit: { title: string; name: string }): boolean {
  const label = (hit.title + " " + hit.name).toLowerCase();
  return input.trim().toLowerCase().split(/ +/).slice(1).every((word) => word === "mcp" || label.includes(word));
}
