// The first lines of a skill's own SKILL.md as plain text, for its preview on the skills tab. Markdown marks, comments,
// images, tables and code blocks are left out: the preview is read at a glance, the whole file is on the skill's page.
export type PeekLine = { kind: "head" | "text" | "item"; text: string };

const plain = (s: string) =>
  s
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/<\/?[a-z][^>]*>/gi, "")
    .replace(/(\*\*|__|`)/g, "")
    .replace(/(^|\s)\*([^*\s][^*]*)\*/g, "$1$2")
    .replace(/\s+/g, " ")
    .trim();

export function peek(md: string, lines = 9): PeekLine[] {
  const out: PeekLine[] = [];
  let open = false; // the last text line can still take the next one: a paragraph wrapped in the file
  const body = md.replace(/<!--[\s\S]*?(-->|$)/g, "").replace(/^(```|~~~)[\s\S]*?(^\1[^\n]*$|(?![\s\S]))/gm, "");
  for (const raw of body.split(/\r?\n/)) {
    const line = raw.trim();
    const mark = /^(#{1,6}|[-*+]|\d+[.)])\s+(.*)$/.exec(line);
    const text = plain(mark ? mark[2] : line.replace(/^>\s?/, ""));
    if (!text || line.startsWith("|") || /^[-*_=\s]+$/.test(line)) {
      open = false;
      continue;
    }
    const last = out.at(-1);
    if (!mark && open && last) last.text += ` ${text}`;
    else if (out.length === lines) break;
    else out.push({ kind: mark ? (mark[1].startsWith("#") ? "head" : "item") : "text", text });
    open = true;
  }
  return out.map((l) => ({ ...l, text: l.text.length > 220 ? `${l.text.slice(0, 219)}…` : l.text }));
}
