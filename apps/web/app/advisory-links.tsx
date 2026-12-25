import { advisoryUrl } from "@/lib/site";

// Advisory ids in a signal's evidence link to their page, and a package's npm or PyPI address to itself.
const ADVISORY = /\b((?:GHSA|PYSEC|MAL|CVE|OSV|RUSTSEC|GO)-[\w-]+|https:\/\/(?:www\.npmjs\.com\/package|pypi\.org\/project)\/[\w@./-]+)/;
export const withLinks = (e: string) =>
  e.split(ADVISORY).map((p, i) =>
    i % 2 ? (
      <a key={i} href={p.startsWith("https:") ? p : advisoryUrl(p)} target="_blank" rel="noopener noreferrer" className="underline decoration-line underline-offset-2 hover:decoration-fg">
        {p}
      </a>
    ) : (
      p
    ),
  );

export const SEV = { high: "text-sev-high", medium: "text-sev-medium", low: "text-sev-low", info: "text-sev-info" };
