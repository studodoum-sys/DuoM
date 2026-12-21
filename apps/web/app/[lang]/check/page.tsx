import Link from "next/link";
import { Code } from "@/app/code";
import { langAlternates } from "@/lib/i18n/config";
import { getLang, getT } from "@/lib/i18n/server";
import { C } from "../docs/parts";
import { configFiles } from "../../../../../packages/cli/src/audit.mjs";
import { Checker } from "./checker";

// The same places `duom audit` looks in.
const places = (platform: "darwin" | "win32") =>
  configFiles({ home: "~", cwd: ".", platform, env: { ...process.env, APPDATA: "%APPDATA%" } })
    .filter((x) => x.scope === "user")
    .map((x) => ({ tool: x.tool, file: x.file.replaceAll("\\", "/") }));
const WIN = places("win32");
const PLACES = places("darwin").map((x, i) => ({ tool: x.tool, mac: x.file, win: WIN[i].file }));

export async function generateMetadata() {
  const { check: c } = await getT();
  return { title: c.title, description: c.description, alternates: langAlternates("/check", await getLang()) };
}

export default async function CheckPage() {
  const { check: c } = await getT();
  return (
    <div className="pt-10 sm:pt-20">
      <header className="mx-auto max-w-3xl text-center">
        <h1 className="font-display text-balance text-[30px] font-semibold leading-[1.15] tracking-[-0.035em] sm:text-[42px]">{c.h1}</h1>
        <p className="mx-auto mt-3 max-w-2xl text-balance text-[15px] leading-relaxed text-muted sm:text-[17px]">{c.lead}</p>
      </header>
      <div className="mx-auto mt-10 max-w-3xl">
        <Checker />
        <div className="mt-20 space-y-12 text-[15px] leading-7">
          <section className="space-y-3">
            <h2 className="text-xl font-semibold">{c.whereTitle}</h2>
            <dl className="divide-y divide-line">
              {PLACES.map((x) => (
                <div key={x.tool} className="grid gap-x-6 py-3 sm:grid-cols-[140px_1fr]">
                  <dt className="font-medium">{x.tool}</dt>
                  <dd className="min-w-0 break-words text-muted">
                    <C>{x.mac}</C>
                    {x.win !== x.mac && (
                      <span className="block">
                        Windows: <C>{x.win}</C>
                      </span>
                    )}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="text-[13px] leading-6 text-muted">{c.whereNote}</p>
          </section>
          <section className="space-y-3">
            <h2 className="text-xl font-semibold">{c.allTitle}</h2>
            <p className="text-muted">{c.allText}</p>
            <Code text={"npx @duom/cli audit"} />
            <p className="text-muted">
              {c.teamText}{" "}
              <Link href="/docs#pull-requests" className="text-fg underline underline-offset-2">
                {c.teamLink}
              </Link>
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
