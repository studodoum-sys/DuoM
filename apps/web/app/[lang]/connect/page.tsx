import Link from "next/link";
import { langAlternates } from "@/lib/i18n/config";
import { rich } from "@/lib/i18n/rich";
import { getLang, getT } from "@/lib/i18n/server";
import { installOptions } from "@/lib/install-config";
import { CLAUDE_PLUGIN_URL, OG_IMAGE, SITE } from "@/lib/site";
import { ConnectPanel } from "./panel";

export async function generateMetadata() {
  const { connect: c } = await getT();
  return { title: c.title, description: c.description, alternates: langAlternates("/connect", await getLang()), openGraph: { title: c.h1, description: c.description, images: [OG_IMAGE] } };
}

// DuoM's own read-only server, for every tool. In Claude Code for every project, not only the folder the command runs in.
const clients = installOptions({ name: "io.github.studodoum-sys/duom", version: "", remotes: [{ type: "streamable-http", url: `${SITE}/mcp` }] })
  .flatMap((o) => o.clients)
  .map((c) => (c.id === "claude-code" ? { ...c, command: `claude mcp add -s user -t http duom ${SITE}/mcp` } : c))
  .sort((a, b) => Number(b.id === "claude-code") - Number(a.id === "claude-code"));

const h2 = "text-balance text-[22px] font-semibold leading-tight tracking-[-0.025em] sm:text-[26px]";
const cols = "grid gap-x-12 gap-y-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] xl:gap-x-16";
const row = "grid gap-x-6 gap-y-1 sm:grid-cols-[104px_minmax(0,1fr)]";
const link = "text-fg underline underline-offset-2";

export default async function ConnectPage() {
  const { connect: c, check } = await getT();
  return (
    <div className="space-y-20 pt-2 sm:space-y-24 sm:pt-6">
      <div className={cols}>
        <div>
          <h1 className="page-title text-balance">{c.h1}</h1>
          <p className="mt-4 text-pretty text-[15px] leading-relaxed text-muted">{c.lead}</p>
        </div>
        <div className="min-w-0 space-y-4">
          <ConnectPanel clients={clients} />
          <p className="px-5 text-[13px] text-muted sm:px-6">
            {c.pluginText}{" "}
            <a href={CLAUDE_PLUGIN_URL} target="_blank" rel="noopener noreferrer" className={link}>
              {c.pluginLink}
            </a>
          </p>
        </div>
      </div>
      <section className={cols}>
        <div className="max-w-md space-y-3 text-pretty text-[15px] leading-relaxed text-muted">
          <h2 className={`${h2} text-fg`}>{c.realTitle}</h2>
          <p>{c.realText}</p>
          <p>
            <Link href="/malware#reported" className={link}>
              {check.malLink}
            </Link>
          </p>
        </div>
        <dl className="space-y-6 text-pretty text-[15px] leading-relaxed">
          <div className={row}>
            <dt className="text-muted">{c.me}</dt>
            <dd>{c.request}</dd>
          </div>
          <div className={row}>
            <dt className="text-muted">Claude Code</dt>
            <dd className="space-y-3">
              {c.answer.map((p) => (
                <p key={p}>
                  {rich(p, {
                    id: (
                      <a href="https://osv.dev/vulnerability/MAL-2026-21771" target="_blank" rel="noopener noreferrer" className={link}>
                        MAL-2026-21771
                      </a>
                    ),
                  })}
                </p>
              ))}
            </dd>
          </div>
        </dl>
      </section>
      <section className={cols}>
        <h2 className={h2}>{c.factsTitle}</h2>
        <dl className="space-y-4 text-pretty text-[15px] leading-relaxed">
          {c.facts.map(([k, v]) => (
            <div key={k} className={row}>
              <dt className="text-muted">{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
