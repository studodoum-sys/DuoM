// The skills tab's first screen: shelves instead of one long list, where a single repo filled the top 15 places.
type Shelved = { name: string; ownerName: string | null; category: string | null; featured: boolean; icon: string | null };
const owner = (r: Shelved) => r.ownerName ?? r.name.split("/")[1] ?? r.name;

// Rows come most popular first. Each shelf takes at most one skill per maker; "other" and small categories get no shelf
// (they stay in the chips). Makers: official ones, most skills first, with the icon of their most popular skill.
export function pickShelves<T extends Shelved>(rows: T[], size = 8, perCat = 4, minCat = 20) {
  const take = (list: T[], n: number) => {
    const seen = new Set<string>();
    return list.filter((r) => !seen.has(owner(r)) && seen.add(owner(r))).slice(0, n);
  };
  const makers = new Map<string, { id: string; icon: string | null; count: number }>();
  const groups = new Map<string, T[]>();
  for (const r of rows) {
    if (r.featured) {
      const m = makers.get(owner(r)) ?? { id: owner(r), icon: r.icon, count: 0 };
      makers.set(owner(r), { ...m, icon: m.icon ?? r.icon, count: m.count + 1 });
    }
    const c = r.category ?? "other";
    groups.set(c, [...(groups.get(c) ?? []), r]);
  }
  const bySize = [...groups].sort((a, b) => b[1].length - a[1].length);
  return {
    popular: take(rows, size),
    makers: [...makers.values()].sort((a, b) => b.count - a.count),
    // Chips: every category with its count, "other" last.
    chips: [...bySize.filter(([id]) => id !== "other"), ...bySize.filter(([id]) => id === "other")].map(([id, list]) => ({ id, total: list.length })),
    cats: bySize
      .filter(([id, list]) => id !== "other" && list.length >= minCat)
      .map(([id, list]) => ({ id, total: list.length, rows: take(list, perCat) }))
      .filter((c) => c.rows.length === perCat), // a shelf for a handful of skills looks empty
  };
}
