import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Code } from "@/app/code";
import { SignInBand } from "@/app/sign-in-band";
import { checkPicks } from "@/lib/catalog";
import { langAlternates } from "@/lib/i18n/config";
import { CONNECT_TEXT } from "@/lib/connect-text";
import { getLang, getT } from "@/lib/i18n/server";
import { OG_IMAGE } from "@/lib/site";
import { configFiles } from "../../../../../packages/cli/src/audit.mjs";
import { CheckDesk } from "./desk";
import { PathCopy } from "./path-copy";
import type { System } from "@/lib/system";

// The same places `duom audit` looks in.
const places = (platform: System) =>
  configFiles({ home: "~", cwd: ".", platform, env: { NODE_ENV: "production", APPDATA: "%APPDATA%" } })
    .filter((x) => x.scope === "user")
    .map((x) => ({ tool: x.tool, file: x.file.replaceAll("\\", "/") }));
const [WIN, LINUX] = [places("win32"), places("linux")];
const PLACES = places("darwin").map((x, i) => ({ tool: x.tool, darwin: x.file, win32: WIN[i].file, default: LINUX[i].file }));

export async function generateMetadata() {
  const { check: c } = await getT();
  return { title: c.title, description: c.description, alternates: langAlternates("/check", await getLang()), openGraph: { title: c.h1, description: c.description, images: [OG_IMAGE] } };
}

async function popular() {
  await connection(); // the catalog is read at request time, not while building
  return checkPicks();
}

const h2 = "text-balance text-[22px] font-semibold leading-tight tracking-[-0.025em] sm:text-[26px]";

export default async function CheckPage() {
  const [{ check: c }, lang] = await Promise.all([getT(), getLang()]);
  return (
    <div className="space-y-20 pt-2 sm:space-y-24 sm:pt-6">
      <CheckDesk popular={popular()} connect={CONNECT_TEXT[lang]}>
        <h1 className="page-title">{c.h1}</h1>
        <p className="mt-4 text-pretty text-[15px] leading-relaxed text-muted">{c.lead}</p>
        <Link href="/errors" className="mt-2 block w-fit text-[14px] text-muted underline decoration-line underline-offset-2 pointer-coarse:py-2 hover:text-fg">
          {CONNECT_TEXT[lang].checkLink}
        </Link>
      </CheckDesk>
      <section id="all" className="grid scroll-mt-24 gap-x-12 gap-y-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] xl:gap-x-16">
        <div className="space-y-3">
          <h2 className={h2}>{c.allTitle}</h2>
          <p className="max-w-md text-pretty text-[15px] leading-relaxed text-muted">{c.allText}</p>
        </div>
        <div className="space-y-4 self-center text-[15px]">
          <Code text={"npx @duom/cli audit"} />
          <p className="pt-2 text-muted">{c.watchText}</p>
          <Code text={"npx @duom/cli watch"} />
          <p className="text-muted">
            {c.malText}{" "}
            <Link href="/malware" className="text-fg underline underline-offset-2">
              {c.malLink}
            </Link>
          </p>
          <p className="text-muted">
            {c.teamText}{" "}
            <Link href="/docs#pull-requests" className="text-fg underline underline-offset-2">
              {c.teamLink}
            </Link>
          </p>
          <p className="text-muted">
            {c.diffText}{" "}
            <Link href="/compare" className="text-fg underline underline-offset-2">
              {c.diffLink}
            </Link>
          </p>
        </div>
      </section>
      <section id="where" className="scroll-mt-24 space-y-6">
        <div className="space-y-3">
          <h2 className={h2}>{c.whereTitle}</h2>
          <p className="max-w-2xl text-pretty text-[15px] leading-relaxed text-muted">{c.whereHow}</p>
        </div>
        <dl className="grid gap-x-10 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
          {PLACES.map((x) => (
            <div key={x.tool} className="min-w-0 border-t border-line pt-4">
              <dt className="flex items-center justify-between gap-3 text-[15px] font-semibold">
                {x.tool}
                <PathCopy path={x} />
              </dt>
              <dd className="mt-1 space-y-1 break-words font-mono text-[12px] leading-5 text-muted">
                <p>{x.default === x.darwin ? x.darwin : `Mac: ${x.darwin}`}</p>
                {x.win32 !== x.darwin && <p>Windows: {x.win32}</p>}
                {x.default !== x.darwin && <p>Linux: {x.default}</p>}
              </dd>
            </div>
          ))}
        </dl>
        <p className="max-w-2xl text-pretty text-[13px] leading-6 text-muted">{c.whereNote}</p>
      </section>
      <Suspense fallback={null}>
        <SignInBand next="/check" />
      </Suspense>
    </div>
  );
}
