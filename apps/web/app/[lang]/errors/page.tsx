import Link from "@/app/lang-link";
import { CONNECT_TEXT } from "@/lib/connect-text";
import type { ErrorId } from "@/lib/connect";
import { langAlternates } from "@/lib/i18n/config";
import { getLang } from "@/lib/i18n/server";
import { OG_IMAGE } from "@/lib/site";
import { CheckDesk } from "../check/desk";
import { ERROR_GUIDES } from "./content";

// What the tools print, the most common first.
const PRINTED: [ErrorId, string][] = [
  ["closed", "MCP error -32000: Connection closed"],
  ["program", "spawn npx ENOENT"],
  ["timeout", "MCP error -32001: Request timed out"],
  ["json", "MCP config is not a valid JSON"],
  ["login", "Needs authentication / 401 Unauthorized"],
  ["address", "Non-200 status code (404), (405)"],
  ["noPackage", "npm error 404 … is not in this registry"],
  ["noVersion", "npm error notarget No matching version found"],
  ["file", "Cannot find module"],
  ["half", "Cannot find module … npm-cache/_npx"],
  ["refused", "connect ECONNREFUSED"],
  ["stdout", "Unexpected token … is not valid JSON"],
  ["node", "npm warn EBADENGINE Unsupported engine"],
  ["policy", "running scripts is disabled on this system"],
  ["dash", "error: unknown option '-y'"],
];

export async function generateMetadata() {
  const lang = await getLang();
  const x = CONNECT_TEXT[lang];
  return { title: x.title, description: x.description, alternates: langAlternates("/errors", lang), openGraph: { title: x.title, description: x.description, images: [OG_IMAGE] } };
}

export default async function ErrorsPage() {
  const lang = await getLang();
  const x = CONNECT_TEXT[lang];
  return (
    <div className="space-y-20 pt-2 sm:space-y-24 sm:pt-6">
      <CheckDesk connect={x}>
        <h1 className="page-title">{x.h1}</h1>
        <p className="mt-4 text-pretty text-[15px] leading-relaxed text-muted">{x.lead}</p>
      </CheckDesk>
      <section className="grid gap-x-12 gap-y-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] xl:gap-x-16">
        <div className="max-w-md">
          <h2 className="text-balance text-[22px] font-semibold leading-tight tracking-[-0.025em] sm:text-[26px]">{x.listTitle}</h2>
          <p className="mt-3 text-pretty text-[15px] leading-relaxed text-muted">{x.listText}</p>
          <h3 className="mt-8 text-[13px] text-muted">{x.guides}</h3>
          <ul className="mt-1">
            {ERROR_GUIDES.map((g) => (
              <li key={g.slug}>
                <Link href={`/errors/${g.slug}`} className="inline-block py-1.5 text-pretty text-[15px] underline decoration-line underline-offset-2 hover:decoration-fg">
                  {g[lang === "ko" ? "ko" : "en"].title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <ul className="divide-y divide-line">
          {PRINTED.map(([id, printed]) => (
            <li key={id} className="space-y-1 py-4 first:pt-1">
              <p className="break-words font-mono text-[12px] leading-5 text-muted">{printed}</p>
              <h3 className="text-pretty text-[15px] font-semibold leading-6 tracking-[-0.01em]">{x.errors[id].why}</h3>
              <p className="text-pretty text-[14px] leading-6 text-muted">{x.errors[id].todo}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
