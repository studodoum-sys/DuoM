// SITE=https://duom.cloud npx tsx scripts/indexnow.ts <days|all> [send]: tells the search engines in IndexNow which pages of the live sitemap changed in
// the last days. Without "send" it only counts. Nothing but addresses that are in the public sitemap leaves here.
import { batches, KEY } from "@/lib/indexnow";

const [days = "2", send] = process.argv.slice(2);
const SITE = process.env.SITE ?? ""; // the workflow's own name for the live site; empty fails at the first request

async function main() {
  if (days !== "all" && !(Number(days) > 0)) throw new Error("days: a number, or all");
  const map = await fetch(`${SITE}/sitemap.xml`, { signal: AbortSignal.timeout(60_000) });
  if (!map.ok) throw new Error(`sitemap ${map.status}`);
  const all = batches(await map.text(), days === "all" ? undefined : Number(days));
  console.log(`${all.flat().length} addresses in ${all.length} requests`);
  if (send !== "send") return;
  for (const urlList of all) {
    const r = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "content-type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host: new URL(SITE).host, key: KEY, urlList }),
      signal: AbortSignal.timeout(60_000),
    });
    console.log(`sent ${urlList.length}: ${r.status}`);
    if (!r.ok) throw new Error(`refused ${r.status}: ${(await r.text()).slice(0, 200)}`); // 429: too many, tomorrow's run tries again
    await new Promise((go) => setTimeout(go, 5_000));
  }
}
main().catch((e) => (console.error(String(e).slice(0, 300)), process.exit(1)));
