import Link from "@/app/lang-link";
import { PicksPage } from "@/app/picks";
import { langAlternates } from "@/lib/i18n/config";
import { getLang, getT } from "@/lib/i18n/server";
import { OG_IMAGE } from "@/lib/site";
import { GOALS, GOOGLE_HELP, START } from "@/lib/start";

export async function generateMetadata() {
  const lang = await getLang();
  const { title, description } = START[lang];
  return { title, description, alternates: langAlternates("/start", lang), openGraph: { title, description, images: [OG_IMAGE] } };
}

export default async function StartPage() {
  const [t, lang] = await Promise.all([getT(), getLang()]);
  const c = START[lang];
  return (
    <PicksPage type="mcp" goals={GOALS} copy={c}>
      <p className="mt-14 text-pretty text-[15px] leading-relaxed text-muted">
        {t.install.appOpen}{" "}
        <Link href="/connectors" className="text-fg underline underline-offset-2">{t.catalog.startConnectors}</Link>
      </p>
      <p className="mt-2 text-pretty text-[15px] leading-relaxed text-muted">
        {c.google}{" "}
        <a href={GOOGLE_HELP} target="_blank" rel="noopener noreferrer" className="text-fg underline underline-offset-2">
          {c.googleLink}
        </a>
      </p>
    </PicksPage>
  );
}
