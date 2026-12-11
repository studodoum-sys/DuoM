// The README badge: "DuoM | no risk signals", "DuoM | caution · 3" ... Only fixed words and a count go in, so the SVG
// never carries third-party text.
const COLORS = { high: "#dc2626", medium: "#b45309", other: "#6b7280", none: "#2f6fbf" };

export function badgeText(s: { signalCount: number; signalLevel: string | null } | null) {
  if (!s) return { text: "not listed", color: COLORS.other };
  if (!s.signalCount) return { text: "no risk signals", color: COLORS.none };
  if (s.signalLevel === "high") return { text: `high risk · ${s.signalCount}`, color: COLORS.high };
  if (s.signalLevel === "medium") return { text: `caution · ${s.signalCount}`, color: COLORS.medium };
  return { text: `info · ${s.signalCount}`, color: COLORS.other };
}

// Shields-style flat badge. shortcut: widths from an average glyph width (Verdana 11px ~6.5px), not real metrics.
export function badgeSvg({ text, color }: { text: string; color: string }) {
  const w = (s: string) => Math.round(s.length * 6.5 + 12);
  const [l, r] = [w("DuoM"), w(text)];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${l + r}" height="20" role="img" aria-label="DuoM: ${text}"><title>DuoM: ${text}</title><rect width="${l}" height="20" fill="#1e1f24"/><rect x="${l}" width="${r}" height="20" fill="${color}"/><g fill="#fff" font-family="Verdana,DejaVu Sans,sans-serif" font-size="11" text-anchor="middle"><text x="${l / 2}" y="14">DuoM</text><text x="${l + r / 2}" y="14">${text}</text></g></svg>`;
}
