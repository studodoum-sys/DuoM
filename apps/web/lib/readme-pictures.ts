import type { ExtraProps } from "react-markdown";
import type rehypeSanitize from "rehype-sanitize";

export type Root = Parameters<ReturnType<typeof rehypeSanitize>>[0];
export type Element = NonNullable<ExtraProps["node"]>;
type Children = Root["children"] | Element["children"];

// "a.png 1x, b.png 2x": an address and an optional size, each entry ended by a comma. Read word by word:
// one pattern for the whole line would let a README keep the server busy for minutes.
function resolveSrcset(srcset: string, resolve: (url: string) => string) {
  const entries: { url: string; size: string }[] = [];
  let open = false; // the last address can still get its size
  for (const word of srcset.split(/\s+/)) {
    const last = entries.at(-1);
    const size = open && last ? (/^[\d.]+[wxh](?=,|$)/.exec(word)?.[0] ?? "") : "";
    if (size && last) last.size = ` ${size}`;
    let from = size.length, to = word.length;
    while (word[from] === ",") from++;
    while (to > from && word[to - 1] === ",") to--;
    if (to > from) entries.push({ url: resolve(word.slice(from, to)), size: "" });
    open = !word.endsWith(",");
  }
  return entries.flatMap((e) => (e.url ? [e.url + e.size] : [])).join(", ");
}

const themeOf = (el: Element) => /prefers-color-scheme\s*:\s*(dark|light)/i.exec(String(el.properties.media ?? ""))?.[1].toLowerCase();

// The picture as one theme sees it: the other theme's sources go, and its own no longer ask about the computer's setting.
// Only sources and images are copied: copying nested pictures would double the page at every level.
function forTheme(picture: Element, theme: "dark" | "light"): Element {
  const children = picture.children.flatMap((c): Element["children"] => {
    if (c.type !== "element") return [];
    if (c.tagName === "img") return [structuredClone(c)];
    if (c.tagName !== "source") return [];
    const t = themeOf(c);
    if (t && t !== theme) return [];
    const { media, ...properties } = c.properties;
    const rest = String(media ?? "").split(" and ").filter((m) => m && !/prefers-color-scheme/i.test(m)).join(" and ");
    return [{ ...c, properties: rest ? { ...properties, media: rest } : properties }];
  });
  return { ...picture, properties: { ...picture.properties, className: [`${theme}-only`] }, children };
}

// README pictures, after sanitizing. react-markdown resolves src but not srcset, so a relative one would load from duom.cloud.
// And prefers-color-scheme asks the computer, not the site's own theme: such a picture is written once per theme (globals.css shows one).
export function readmePictures(resolve: (url: string) => string) {
  const walk = (nodes: Children) => {
    for (let i = nodes.length - 1; i >= 0; i--) {
      const el = nodes[i];
      if (el.type !== "element") continue;
      if (typeof el.properties.srcSet === "string") {
        const srcSet = resolveSrcset(el.properties.srcSet, resolve);
        if (srcSet) el.properties.srcSet = srcSet;
        else if (el.tagName === "source") { nodes.splice(i, 1); continue; }
        else delete el.properties.srcSet;
      }
      walk(el.children);
      const has = (test: (c: Element) => unknown) => el.children.some((c) => c.type === "element" && test(c));
      if (el.tagName === "picture" && has(themeOf) && has((c) => c.tagName === "img")) nodes.splice(i, 1, forTheme(el, "dark"), forTheme(el, "light"));
    }
  };
  return (tree: Root) => walk(tree.children);
}
