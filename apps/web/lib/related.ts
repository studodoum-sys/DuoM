// "Similar servers" on a server page: for each server, the ones whose title, short name and description share the most
// telling words (a word few servers use counts more). Worked out for all of them at once by the `related` job: ~25 s for 61,000.
export type RelatedRow = { name: string; title: string; description: string; ownerName: string; popularity: number; offered: boolean };

const COMMON = 2500; // a word on more servers than this says little about one of them, and following it makes the job slow
const ALIKE = 0.16; // below this only stray words match; no list is better than a wrong one

const words = (s: string) => s.toLowerCase().match(/[\p{L}\p{N}]{2,}/gu) ?? [];

export function relatedServers(rows: RelatedRow[], max = 6): Map<string, string[]> {
  const weights = rows.map((r) => {
    const m = new Map(words(r.description).map((w) => [w, 1]));
    for (const w of words(`${r.title} ${r.name.replace(/^.*\//, "")}`)) m.set(w, 2);
    return m;
  });
  const uses = new Map<string, number>();
  for (const m of weights) for (const w of m.keys()) uses.set(w, (uses.get(w) ?? 0) + 1);

  // Each server as a unit-length list of words; for each word, the servers that may be offered.
  const having = new Map<string, { row: number; value: number; named: boolean }[]>();
  const vectors = weights.map((m, row) => {
    const all = [...m].map(([word, weight]) => ({ word, named: weight === 2, n: uses.get(word) ?? 1, value: weight * Math.log(rows.length / (uses.get(word) ?? 1)) }));
    const length = Math.hypot(...all.map((x) => x.value)) || 1;
    const vector = all.filter((x) => x.n > 1 && x.n <= COMMON).map((x) => ({ word: x.word, named: x.named, value: x.value / length }));
    if (rows[row].offered)
      for (const { word, value, named } of vector) {
        const list = having.get(word);
        if (list) list.push({ row, value, named });
        else having.set(word, [{ row, value, named }]);
      }
    return vector;
  });

  const out = new Map<string, string[]>();
  const alike = new Float64Array(rows.length);
  const shared = new Uint8Array(rows.length);
  rows.forEach((r, i) => {
    const touched: number[] = [];
    // A single shared word counts only when both are named after it: "rpc" in a description put "Solana RPC" next to "Bitdefender".
    for (const { word, value, named } of vectors[i])
      for (const other of having.get(word) ?? []) {
        if (!shared[other.row]) touched.push(other.row);
        shared[other.row] = Math.min(2, shared[other.row] + (named && other.named ? 2 : 1));
        alike[other.row] += value * other.value;
      }
    // One per maker and per title: none of this maker's own, and no stranger's server under this one's exact name.
    const makers = new Set([r.ownerName.toLowerCase()]);
    const titles = new Set([r.title.toLowerCase()]);
    const best: string[] = [];
    for (const j of touched.filter((x) => alike[x] >= ALIKE && shared[x] > 1).sort((a, b) => alike[b] - alike[a] || rows[b].popularity - rows[a].popularity)) {
      const maker = rows[j].ownerName.toLowerCase();
      const title = rows[j].title.toLowerCase();
      if (makers.has(maker) || titles.has(title)) continue;
      makers.add(maker);
      titles.add(title);
      best.push(rows[j].name);
      if (best.length === max) break;
    }
    for (const j of touched) alike[j] = shared[j] = 0;
    if (best.length) out.set(r.name, best);
  });
  return out;
}
