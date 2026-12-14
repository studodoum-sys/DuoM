// The first page of the home list: one item per maker, the maker's others moved to the end of the page
// (six editors from one maker no longer fill the first screen). Order is otherwise kept.
export function spreadOwners<T extends { ownerName: string | null }>(rows: T[]): T[] {
  const seen = new Set<string>();
  const first: T[] = [];
  const later: T[] = [];
  for (const r of rows) {
    const k = r.ownerName?.toLowerCase();
    if (k && seen.has(k)) later.push(r);
    else {
      if (k) seen.add(k);
      first.push(r);
    }
  }
  return [...first, ...later];
}
