import Link from "@/app/lang-link";
import { PicksPage } from "@/app/picks";
import { langAlternates } from "@/lib/i18n/config";
import { getLang, getT } from "@/lib/i18n/server";
import { OG_IMAGE } from "@/lib/site";
import { CLAUDE_CONNECTORS_HELP } from "@/lib/item-install";
import { CONNECTOR_GOALS, CONNECTOR_START } from "@/lib/connector-start";
import { GOOGLE_HELP } from "@/lib/start";
import { ForApp } from "./for-app";

const link = "text-fg underline underline-offset-2";
const h2 = "text-[20px] font-semibold tracking-[-0.01em] text-fg";

export async function generateMetadata() {
  const lang = await getLang();
  const { title, description } = CONNECTOR_START[lang];
  return { title, description, alternates: langAlternates("/connectors", lang), openGraph: { title, description, images: [OG_IMAGE] } };
}

export default async function ConnectorsPage() {
  const [t, lang] = await Promise.all([getT(), getLang()]);
  const c = CONNECTOR_START[lang];
  return (
    <ForApp>
      <PicksPage type="mcp" goals={CONNECTOR_GOALS} copy={c}>
        <div className="mt-16 space-y-12 border-t border-line pt-12 text-pretty text-[15px] leading-relaxed text-muted">
          <section id="install" className="scroll-mt-32 space-y-3">
            <h2 className={h2}>{c.how}</h2>
            <ol className="list-decimal space-y-1.5 pl-5">
              {c.steps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
            <p>
              {c.plan}{" "}
              <a href={CLAUDE_CONNECTORS_HELP[lang]} target="_blank" rel="noopener noreferrer" className={link}>{t.install.appHelp}</a>
            </p>
            <p>
              {c.google}{" "}
              {lang === "ko" ? (
                <Link href="/guides/claude-google" className={link}>{c.googleLink}</Link>
              ) : (
                <a href={GOOGLE_HELP} target="_blank" rel="noopener noreferrer" className={link}>{c.googleLink}</a>
              )}
            </p>
          </section>
          <section className="space-y-3">
            <h2 className={h2}>{c.other}</h2>
            <p>
              {c.otherText} <Link href="/?type=mcp" className={link}>{c.otherLink}</Link>
            </p>
          </section>
          <section className="space-y-3">
            <h2 className={h2}>{c.safe}</h2>
            <p>{c.safeText}</p>
          </section>
          <section className="space-y-3">
            <h2 className={h2}>{c.what}</h2>
            <p>
              {c.whatText} <Link href="/skills" className={link}>{t.catalog.startSkills}</Link>
            </p>
          </section>
        </div>
      </PicksPage>
    </ForApp>
  );
}
