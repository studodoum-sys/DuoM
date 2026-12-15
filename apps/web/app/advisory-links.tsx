// OSV advisory ids in a known-vulnerability signal's evidence link to their OSV page.
const ADVISORY = /\b((?:GHSA|PYSEC|MAL|CVE|OSV|RUSTSEC|GO)-[\w-]+)/;
export const withLinks = (e: string) =>
  e.split(ADVISORY).map((p, i) =>
    i % 2 ? (
      <a key={i} href={`https://osv.dev/vulnerability/${p}`} target="_blank" rel="noopener noreferrer" className="underline decoration-line underline-offset-2 hover:decoration-fg">
        {p}
      </a>
    ) : (
      p
    ),
  );

export const SEV = { high: "text-sev-high", medium: "text-sev-medium", low: "text-sev-low", info: "text-sev-info" };
