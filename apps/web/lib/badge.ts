// The README badge: "DuoM | duom: no signals", "DuoM | playwright-mcp: caution · 3" ... The server's short name is in it, so
// a badge copied onto someone else's README shows whose result it is. Only fixed words, a count and that escaped name go in.
const COLORS = { high: "#dc2626", medium: "#b45309", other: "#6b7280", none: "#007ec6" };

type BadgeItem = { name: string; signalCount: number; signalLevel: string | null; infoCount?: number; pending?: boolean };

// Last part of the name, at most 24 characters: io.github.microsoft/playwright-mcp -> playwright-mcp.
export const shortName = (name: string) => {
  const s = name.split("/").pop() || name;
  return s.length > 24 ? `${s.slice(0, 23)}…` : s;
};

export function badgeText(s: BadgeItem | null) {
  if (!s) return { text: "not listed", color: COLORS.other };
  const n = shortName(s.name);
  if (s.signalLevel === "high") return { text: `${n}: high risk · ${s.signalCount}`, color: COLORS.high };
  if (s.signalLevel === "medium") return { text: `${n}: caution · ${s.signalCount}`, color: COLORS.medium };
  if (s.signalCount) return { text: `${n}: ${s.signalLevel === "low" ? "low" : "info"} · ${s.signalCount}`, color: COLORS.other };
  // Nothing found yet in a package DuoM has not read: never shown as "no signals".
  if (s.pending) return { text: `${n}: not checked yet`, color: COLORS.other };
  if (s.infoCount) return { text: `${n}: info · ${s.infoCount}`, color: COLORS.other };
  return { text: `${n}: no signals`, color: COLORS.none };
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// Widths of the characters from space to ~ in Verdana 11px, in tenths of a pixel: what shields.io measures with too.
const WIDTHS = [
  39, 43, 50, 90, 70, 118, 80, 30, 50, 50, 70, 90, 40, 50, 40, 50, 70, 70, 70, 70, 70, 70, 70, 70, 70, 70, 50, 50, 90, 90, 90, 60,
  110, 75, 75, 77, 85, 70, 63, 85, 83, 46, 50, 76, 61, 93, 82, 87, 66, 87, 76, 75, 68, 81, 75, 109, 75, 68, 75, 50, 50, 50, 90, 70,
  70, 66, 69, 57, 69, 66, 39, 69, 70, 30, 38, 65, 30, 107, 70, 67, 69, 69, 47, 57, 43, 70, 65, 90, 65, 65, 58, 70, 50, 70, 90,
];
export const textWidth = (s: string) => Math.round([...s].reduce((n, c) => n + (c === "·" ? 40 : (WIDTHS[c.charCodeAt(0) - 32] ?? 110)), 0) / 10);

// The same shape as a shields.io flat badge, so it sits in a README's row like the others: rounded, lightly shaded, with the DuoM mark.
export function badgeSvg({ text, color }: { text: string; color: string }) {
  const [label, value] = [textWidth("DuoM"), textWidth(text)];
  const [l, r] = [label + 27, value + 10];
  const t = esc(text);
  // textLength keeps the text inside its half in whatever font the reader has. The dark copy one pixel lower is its shadow.
  const words = (y: number) => `<text x="21.5" y="${y}" textLength="${label}">DuoM</text><text x="${l + 5}" y="${y}" textLength="${value}">${t}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${l + r}" height="20" role="img" aria-label="DuoM: ${t}"><title>DuoM: ${t}</title><linearGradient id="s" x2="0" y2="100%"><stop offset="0" stop-color="#bbb" stop-opacity=".1"/><stop offset="1" stop-opacity=".1"/></linearGradient><clipPath id="r"><rect width="${l + r}" height="20" rx="3"/></clipPath><g clip-path="url(#r)"><rect width="${l}" height="20" fill="#555"/><rect x="${l}" width="${r}" height="20" fill="${color}"/><rect width="${l + r}" height="20" fill="url(#s)"/></g><path transform="translate(5 3) scale(.1167)" d="M33 5.6 95.6 113.8M96 6.5 33 113.5M0 60H65" stroke="#fff" stroke-width="26"/><g font-family="Verdana,Geneva,DejaVu Sans,sans-serif" font-size="11"><g fill="#010101" fill-opacity=".3" aria-hidden="true">${words(15)}</g><g fill="#fff">${words(14)}</g></g></svg>`;
}
