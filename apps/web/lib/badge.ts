// The README badge: "DuoM | duom: no signals", "DuoM | playwright-mcp: caution · 3" ... The server's short name is in it, so
// a badge copied onto someone else's README shows whose result it is. Only fixed words, a count and that escaped name go in.
const COLORS = { high: "#dc2626", medium: "#b45309", other: "#6b7280", none: "#2f6fbf" };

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

// Shields-style flat badge. shortcut: widths from an average glyph width (Verdana 11px ~6.5px), not real metrics.
export function badgeSvg({ text, color }: { text: string; color: string }) {
  const w = (s: string) => Math.round(s.length * 6.5 + 12);
  const [l, r] = [w("DuoM"), w(text)];
  const t = esc(text);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${l + r}" height="20" role="img" aria-label="DuoM: ${t}"><title>DuoM: ${t}</title><rect width="${l}" height="20" fill="#1e1f24"/><rect x="${l}" width="${r}" height="20" fill="${color}"/><g fill="#fff" font-family="Verdana,DejaVu Sans,sans-serif" font-size="11" text-anchor="middle"><text x="${l / 2}" y="14">DuoM</text><text x="${l + r / 2}" y="14">${t}</text></g></svg>`;
}
