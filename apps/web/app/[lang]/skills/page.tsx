import Link from "@/app/lang-link";
import { PicksPage } from "@/app/picks";
import { langAlternates } from "@/lib/i18n/config";
import { rich } from "@/lib/i18n/rich";
import { getLang, getT } from "@/lib/i18n/server";
import { OG_IMAGE } from "@/lib/site";
import { CLAUDE_PLUGINS } from "@/lib/item-install";
import { SKILL_GOALS, SKILL_START } from "@/lib/skill-start";

const link = "text-fg underline underline-offset-2";
const h2 = "text-[20px] font-semibold tracking-[-0.01em]";

export async function generateMetadata() {
  const lang = await getLang();
  const { title, description } = SKILL_START[lang];
  return { title, description, alternates: langAlternates("/skills", lang), openGraph: { title, description, images: [OG_IMAGE] } };
}

export default async function SkillsPage() {
  const [t, lang] = await Promise.all([getT(), getLang()]);
  const c = SKILL_START[lang];
  return (
    <PicksPage type="skill" goals={SKILL_GOALS} copy={c}>
      <div className="mt-16 space-y-12 border-t border-line pt-12 text-pretty text-[15px] leading-relaxed text-muted">
        <section id="install" className="scroll-mt-32 space-y-3">
          <h2 className={`${h2} text-fg`}>{c.how}</h2>
          <h3 className="pt-1 font-semibold text-fg">{c.app}</h3>
          <ol className="list-decimal space-y-1.5 pl-5">
            {c.appSteps.map((s) => (
              <li key={s}>{rich(s, { link: <a href={CLAUDE_PLUGINS} target="_blank" rel="noopener noreferrer" className={link}>claude.ai/plugins</a> })}</li>
            ))}
          </ol>
          <h3 className="pt-3 font-semibold text-fg">{c.tools}</h3>
          <p>{c.toolsText}</p>
        </section>
        <section className="space-y-3">
          <h2 className={`${h2} text-fg`}>{c.safe}</h2>
          <p>{c.safeText}</p>
        </section>
        <section className="space-y-3">
          <h2 className={`${h2} text-fg`}>{c.mcp}</h2>
          <p>
            {c.mcpText} <Link href="/connectors" className={link}>{t.catalog.startConnectors}</Link>
          </p>
        </section>
        <p>
          <Link href="/?type=skill" className={link}>{t.catalog.allSkills}</Link>
        </p>
      </div>
    </PicksPage>
  );
}
