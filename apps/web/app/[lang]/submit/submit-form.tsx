"use client";

import Link from "next/link";
import { startTransition, useActionState, useEffect, useId, useRef, useState } from "react";
import { Code } from "@/app/code";
import { useI18n } from "@/app/i18n";
import { Icon } from "@/app/material-icon";
import { ServerCard, ServerIcon } from "@/app/server-card";
import { shrinkImage } from "@/app/shrink-image";
import { submitMcp, type Draft, type SubmitState } from "@/app/submit-actions";
import { authClient } from "@/lib/auth-client";
import type { CardRow } from "@/lib/catalog";
import { ago } from "@/lib/format";
import { fmt } from "@/lib/i18n/config";
import { SITE } from "@/lib/site";
import type { RepoChoice } from "@/lib/submit";
import { SUBMIT_KINDS } from "@/lib/submit-kinds";

const primary = "press inline-flex h-12 items-center justify-center gap-2.5 rounded-full bg-accent px-7 text-[15px] font-semibold text-on-accent hover:opacity-90 disabled:opacity-50";
const quiet = "inline-flex min-h-11 shrink-0 items-center px-3 text-[14px] text-muted hover:text-fg"; // tall enough for a finger
const column = "fade-in mx-auto mt-10 max-w-[640px]";
// Every field on this page: a filled surface, so it reads as something to type in without a box around it.
const field = "block w-full rounded-xl bg-surface px-4 outline-none placeholder:text-muted/70 hover:bg-line focus:bg-surface focus:ring-1 focus:ring-fg/60 aria-[invalid=true]:ring-1 aria-[invalid=true]:ring-sev-high";

// One question per step, set like the home page's headline.
export function Heading({ title, sub }: { title: string; sub?: string }) {
  return (
    <header className="mx-auto max-w-3xl text-center">
      <h1 tabIndex={-1} className="font-display text-balance text-[30px] font-semibold leading-[1.15] tracking-[-0.035em] outline-none sm:text-[42px]">
        {title}
      </h1>
      {sub && <p className="mx-auto mt-3 max-w-2xl text-balance text-[15px] leading-relaxed text-muted sm:text-[17px]">{sub}</p>}
    </header>
  );
}

// The maker's place in the real list: `children` in the middle, the newest servers around it, fading out.
export function InList({ around, children }: { around: CardRow[]; children: React.ReactNode }) {
  return (
    <div className="mt-10 grid grid-cols-1 gap-4 [mask-image:linear-gradient(#000_52%,transparent)] sm:mt-12 lg:grid-cols-3">
      <div className="min-w-0 lg:col-start-2 lg:row-start-1">{children}</div>
      {around.map((r, i) => (
        <div key={r.name} inert aria-hidden className={`grid min-w-0 opacity-60 ${i > 0 ? "max-lg:hidden" : ""}`}>
          <ServerCard s={r} sort="popular" badge={false} />
        </div>
      ))}
    </div>
  );
}

// Signs in with GitHub, or (link) adds GitHub to the account already signed in with Google or email. Comes back here.
export function GitHubButton({ link }: { link: boolean }) {
  const { t } = useI18n();
  const [state, set] = useState<"idle" | "busy" | "failed">("idle");
  return (
    <div className="space-y-3">
      <button
        disabled={state === "busy"}
        className={primary}
        onClick={async () => {
          set("busy");
          const to = { provider: "github" as const, callbackURL: location.pathname, errorCallbackURL: location.pathname };
          const r = await (link ? authClient.linkSocial(to) : authClient.signIn.social(to)).catch(() => null);
          if (!r || r.error) set("failed");
        }}
      >
        <svg viewBox="0 0 16 16" width="18" height="18" fill="currentColor" aria-hidden>
          <path d="M8 0a8 8 0 0 0-2.53 15.59c.4.07.55-.17.55-.38v-1.33c-2.23.48-2.7-1.07-2.7-1.07-.36-.92-.89-1.17-.89-1.17-.73-.5.05-.49.05-.49.81.06 1.23.83 1.23.83.72 1.23 1.88.87 2.34.67.07-.52.28-.87.51-1.07-1.78-.2-3.65-.89-3.65-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.6 7.6 0 0 1 4 0c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.28.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48v2.2c0 .21.15.46.55.38A8 8 0 0 0 8 0Z" />
        </svg>
        {state === "busy" ? t.submit.reading : link ? t.submit.connectButton : t.signIn.github}
      </button>
      {state === "failed" && (
        <p role="alert" className="text-[13px] text-sev-high">
          {t.submit.noAnswer}
        </p>
      )}
    </div>
  );
}

const avatar = (owner: string) => `https://github.com/${owner}.png?size=128`; // what DuoM finds by itself when nothing is uploaded

// The saved item as its list card, before the catalog itself is read again.
function MyCard({ draft, repo }: { draft: Draft; repo: NonNullable<SubmitState["repo"]> }) {
  const date = new Date(repo.pushed);
  const row: CardRow = {
    name: `io.github.${repo.owner}/${repo.name}`,
    type: "mcp",
    title: draft.title,
    description: draft.description,
    ownerName: repo.owner,
    icon: draft.icon || avatar(repo.owner),
    kinds: [draft.kind],
    auth: null,
    signalCount: 0,
    signalLevel: null,
    updatedAt: date,
    firstSeenAt: date,
    stars: repo.stars,
    weeklyDownloads: null,
    scoredDownloads: null,
    installs: null,
    duomInstalls: 0,
    popularity: 0,
    category: "other",
    featured: false,
  };
  return <ServerCard s={row} sort="popular" badge={false} />;
}

type FlowProps = { login: string; start: string; repos: RepoChoice[] | null; listed: Record<string, string>; below: React.ReactNode };

// Pick a repository, check the details, done. Going back starts over with a fresh state.
export function SubmitFlow(props: FlowProps) {
  const [n, setN] = useState(0);
  const pushed = useRef(false);
  // The steps share one address, so leaving the first one adds a history entry: the browser's Back returns to the list
  // of repositories instead of leaving the page.
  useEffect(() => {
    const back = () => {
      pushed.current = false;
      setN((x) => x + 1);
    };
    addEventListener("popstate", back);
    return () => removeEventListener("popstate", back);
  }, []);
  const entered = () => {
    if (pushed.current) return;
    pushed.current = true;
    history.pushState(null, "");
  };
  return <Flow key={n} {...props} start={n ? "" : props.start} entered={entered} again={() => (pushed.current ? history.back() : setN(n + 1))} />;
}

function Flow({ start, again, entered, below, ...rest }: FlowProps & { again: () => void; entered: () => void }) {
  const { t } = useI18n();
  const s = t.submit;
  const [state, action, pending] = useActionState<SubmitState, FormData>(submitMcp, { step: "repo", turn: 0, draft: { repo: start, title: "", description: "", kind: "npm", id: "", keys: "", icon: "" } });
  const [chosen, setChosen] = useState(start);
  const send = (repo: string) => {
    const f = new FormData();
    f.set("intent", "read");
    f.set("repo", repo);
    startTransition(() => action(f));
  };
  // Opened from "Edit": the repository is already picked.
  const opened = useRef(false);
  useEffect(() => {
    if (!start || opened.current) return;
    opened.current = true;
    send(start);
  });
  // Opened from "Edit" there is no list behind it: Back leads to the page with that link.
  const past = state.step !== "repo" && !start;
  useEffect(() => {
    if (past) entered();
  });

  const message = state.error ?? state.errors?.repo;
  const problem = message && (
    <p role="alert" className="text-center text-[14px] leading-6 text-sev-high">
      {message}{" "}
      {state.name && (
        <Link href={`/servers/${state.name}`} className="text-fg underline underline-offset-2">
          {s.open}
        </Link>
      )}
    </p>
  );

  if (state.step === "done" && state.name && state.repo) {
    const path = state.name.split("/").map(encodeURIComponent).join("/");
    return (
      <div role="status">
        <Heading title={state.waiting ? s.waitTitle : state.update ? s.updated : s.done} sub={state.waiting ? s.waitBody : s.doneBody} />
        <div inert={state.waiting} className="fade-in mx-auto mt-10 max-w-[460px]">
          <MyCard draft={state.draft} repo={state.repo} />
        </div>
        <div className={`${column} !mt-8 space-y-10`}>
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2">
            {state.waiting ? (
              <button onClick={again} className={primary}>
                {s.more}
              </button>
            ) : (
              <>
                <Link href={`/servers/${state.name}`} className={primary}>
                  {s.open}
                </Link>
                <Link href="/?type=mcp&sort=new" className={quiet}>
                  {s.seeNew}
                </Link>
                <button onClick={again} className={quiet}>
                  {s.more}
                </button>
              </>
            )}
          </div>
          {!state.waiting && (
            <>
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-[15px] font-semibold">{s.badge}</h2>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/badge/${path}`} alt="" height={20} className="h-5" />
                </div>
                <Code wrap text={`[![DuoM](${SITE}/badge/${path})](${SITE}/servers/${path})`} />
              </div>
              <div className="space-y-3">
                <h2 className="text-[15px] font-semibold">{s.installCommand}</h2>
                <Code wrap text={`npx @duom/cli@1.4 add ${state.name}`} />
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  if (state.step === "details" && state.repo) return <Details key={state.turn} state={state} repo={state.repo} action={action} pending={pending} problem={problem} again={again} />;

  return (
    <>
      <Picker {...rest} problem={problem} busy={pending ? chosen : ""} read={(repo) => (setChosen(repo), send(repo))} />
      {below}
    </>
  );
}

const SHOWN = 6;

function Picker({ login, repos, listed, read, problem, busy }: Pick<FlowProps, "login" | "repos" | "listed"> & { read: (repo: string) => void; problem: React.ReactNode; busy: string }) {
  const { t, lang } = useI18n();
  const s = t.submit;
  const [q, setQ] = useState("");
  const [all, setAll] = useState(false);
  const address = /github\.com\//i.test(q) ? q.trim() : "";
  const there = (r: RepoChoice) => listed[r.name.toLowerCase()];
  const match = (repos ?? []).filter((r) => `${r.name} ${r.description ?? ""}`.toLowerCase().includes(q.trim().toLowerCase())).sort((a, b) => Number(!!there(a)) - Number(!!there(b)) || Number(b.mcp) - Number(a.mcp));
  // The ones that look like MCP servers first, alone when there are any.
  const likely = match.filter((r) => r.mcp && !there(r));
  const rows = all || q ? match : (likely.length ? likely : match).slice(0, SHOWN);
  const row = "flex w-full items-center gap-5 rounded-card bg-surface px-5 py-4 text-left";
  return (
    <>
      <Heading title={s.pick} sub={s.lead} />
      <div className={`${column} space-y-4`}>
        {/* A handful of repositories needs no search; the field comes with a long list, or when there is none to pick from. */}
        {(!repos || repos.length === 0 || repos.length > SHOWN) && (
          <form
            className="relative"
            onSubmit={(e) => {
              e.preventDefault();
              if (address && !busy) read(address);
            }}
          >
            <Icon name="search" size={20} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
            <input value={q} onChange={(e) => setQ(e.target.value)} aria-label={s.search} placeholder={s.search} autoComplete="off" spellCheck={false} className={`${field} h-12 !pl-12 text-[15px]`} />
          </form>
        )}
        {problem}
        {address ? (
          <button disabled={!!busy} onClick={() => read(address)} className={`${row} press hover:bg-line disabled:opacity-50`}>
            <span className="min-w-0 flex-1 truncate text-[16px] font-medium">{address.replace(/^https?:\/\//, "")}</span>
            <span className="shrink-0 text-[14px] text-muted">{busy ? s.reading : s.useUrl}</span>
          </button>
        ) : (
          <ul className="space-y-2">
            {rows.map((r) => {
              const url = `https://github.com/${login}/${r.name}`;
              const item = there(r);
              const text = (
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[17px] font-semibold tracking-[-0.015em]">{r.name}</span>
                  {r.description && <span className="mt-1 block truncate text-[14px] text-muted">{r.description}</span>}
                </span>
              );
              return (
                <li key={r.name}>
                  {item ? (
                    <Link href={`/servers/${item}`} className={`${row} !bg-transparent hover:!bg-surface`}>
                      {text}
                      <span className="shrink-0 text-[13px] text-muted">{s.listed}</span>
                    </Link>
                  ) : (
                    <button disabled={!!busy} onClick={() => read(url)} className={`${row} press hover:bg-line ${busy && busy !== url ? "opacity-40" : ""}`}>
                      {text}
                      <span className="shrink-0 text-[13px] text-muted" suppressHydrationWarning>
                        {busy === url ? s.reading : r.mcp ? s.looksMcp : r.pushed && ago(new Date(r.pushed), lang)}
                      </span>
                      <Icon name="chevronRight" size={20} className="shrink-0 text-muted" />
                    </button>
                  )}
                </li>
              );
            })}
            {!rows.length && <li className="py-8 text-center text-[14px] text-muted">{repos ? s.noMatch : s.noList}</li>}
          </ul>
        )}
        {!address && match.length > rows.length && (
          <button onClick={() => setAll(true)} className={`${quiet} mx-auto !flex`}>
            {fmt(s.others, { n: match.length - rows.length })}
          </button>
        )}
      </div>
    </>
  );
}

// One choice in the package list: a radio drawn in the page's own tones.
function Option({ on, pick, children }: { on: boolean; pick: () => void; children: React.ReactNode }) {
  return (
    <label className="flex cursor-pointer items-center gap-3 py-3.5 text-[14px] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent">
      <input type="radio" name="from" checked={on} onChange={pick} className="sr-only" />
      <span aria-hidden className={`grid size-[18px] shrink-0 place-items-center rounded-full border ${on ? "border-fg" : "border-muted"}`}>
        {on && <span className="size-2 rounded-full bg-fg" />}
      </span>
      {children}
    </label>
  );
}

// One fact DuoM read from the repository. The button opens `children` under it to change the fact.
function Fact({ label, value, ok, button, onClick, open, children }: { label: string; value: React.ReactNode; ok?: string; button?: string; onClick?: () => void; open?: boolean; children?: React.ReactNode }) {
  return (
    <div className="py-1.5">
      <div className="flex min-h-11 items-center gap-4 text-[14px]">
        <span className="w-20 shrink-0 text-muted">{label}</span>
        <span className="flex min-w-0 flex-1 items-center gap-2">
          {!open && <span className="truncate">{value}</span>}
          {ok && !open && (
            <span title={ok} className="shrink-0">
              <Icon name="check" size={17} />
              <span className="sr-only">{ok}</span>
            </span>
          )}
        </span>
        {button && (
          <button type="button" onClick={onClick} aria-expanded={open} aria-label={`${label}: ${button}`} className={`${quiet} -mr-3`}>
            {button}
          </button>
        )}
      </div>
      {open && <div className="pb-4 pt-1">{children}</div>}
    </div>
  );
}

// The card itself, large, with its name and description edited in place; under it what DuoM read, changed only if wrong.
function Details({ state, repo, action, pending, problem, again }: { state: SubmitState; repo: NonNullable<SubmitState["repo"]>; action: (f: FormData) => void; pending: boolean; problem: React.ReactNode; again: () => void }) {
  const { t } = useI18n();
  const s = t.submit;
  const { errors, found = [] } = state;
  const [d, setD] = useState<Draft>(state.draft);
  const set = (x: Partial<Draft>) => setD((p) => ({ ...p, ...x }));
  const same = found.find((f) => f.kind === d.kind && f.id === d.id);
  const unknown = !state.draft.id && !found.length; // no package to suggest: that is the one thing left to ask
  const [manual, setManual] = useState(!same);
  const [badImage, setBadImage] = useState(!!errors?.icon);
  const [openRun, setOpenRun] = useState(!state.draft.id || !!errors?.id);
  const [openKeys, setOpenKeys] = useState(!!errors?.keys);
  const id = useId();
  // A new step or a refused form: start at what needs fixing, otherwise at the question.
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const at = box.current?.querySelector<HTMLElement>("[aria-invalid=true]") ?? box.current?.querySelector<HTMLElement>("h1");
    at?.focus({ preventScroll: true });
    at?.scrollIntoView({ block: "center" });
  }, []);
  const note = (key: "title" | "description" | "id" | "keys", hint?: string) =>
    (errors?.[key] || hint) && (
      <p id={`${id}-${key}`} role={errors?.[key] ? "alert" : undefined} className={`mt-2 break-words text-[12.5px] leading-5 ${errors?.[key] ? "text-sev-high" : "text-muted"}`}>
        {errors?.[key] ?? hint}
      </p>
    );
  return (
    <div ref={box}>
      <div className="mx-auto mb-4 max-w-[640px]">
        <button type="button" onClick={again} className={`${quiet} -ml-3 gap-1.5`}>
          <Icon name="arrowBack" size={18} />
          {s.back}
        </button>
      </div>
      <Heading title={unknown ? s.detailsRun : state.update ? s.detailsEdit : s.details} sub={unknown ? s.notFound : s.detailsHint} />
      <form action={action} noValidate className={column}>
        <input type="hidden" name="intent" value="publish" />
        <input type="hidden" name="repo" value={d.repo} />
        <input type="hidden" name="kind" value={d.kind} />
        <input type="hidden" name="id" value={d.id} />
        <input type="hidden" name="keys" value={d.keys} />
        <input type="hidden" name="icon" value={d.icon} />
        <div className="flex items-center gap-4 sm:gap-5">
          <label title={t.icon.upload} className="group relative shrink-0 cursor-pointer rounded-[10px] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent">
            <ServerIcon key={d.icon} icon={d.icon || avatar(repo.owner)} name={repo.name} title={d.title || repo.name} size={72} />
            <span className="absolute -bottom-2 -right-2 grid size-7 place-items-center rounded-full bg-accent text-on-accent ring-4 ring-bg group-hover:opacity-90">
              <Icon name="edit" size={15} />
            </span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              aria-label={t.icon.upload}
              className="sr-only"
              onChange={async (e) => {
                const input = e.currentTarget;
                const file = input.files?.[0];
                if (!file) return;
                const icon = await shrinkImage(file);
                input.value = ""; // the same file can be picked again
                setBadImage(!icon);
                if (icon) set({ icon });
              }}
            />
          </label>
          <div className="min-w-0 flex-1">
            <input
              name="title"
              aria-label={s.title}
              aria-invalid={errors?.title ? true : undefined}
              aria-describedby={errors?.title ? `${id}-title` : undefined}
              placeholder={s.title}
              maxLength={60}
              autoComplete="off"
              value={d.title}
              onChange={(e) => set({ title: e.target.value })}
              className={`${field} py-2.5 text-[20px] font-semibold tracking-[-0.025em] sm:text-[24px]`}
            />
            {note("title")}
          </div>
        </div>
        {badImage ? (
          <p role="alert" className="mt-4 text-[12.5px] text-sev-high">
            {t.icon.badType}
          </p>
        ) : (
          d.icon && (
            <button type="button" onClick={() => set({ icon: "" })} className={`${quiet} -ml-3 mt-2 !text-[13px]`}>
              {t.icon.useAuto}
            </button>
          )
        )}
        <textarea
          name="description"
          aria-label={s.description}
          aria-invalid={errors?.description ? true : undefined}
          aria-describedby={`${id}-description`}
          placeholder={s.description}
          rows={2}
          maxLength={300}
          value={d.description}
          onChange={(e) => set({ description: e.target.value })}
          className={`${field} field-sizing-content mt-5 min-h-[calc(2lh+1.5rem)] resize-none py-3 text-[16px] leading-7`}
        />
        {note("description", s.descriptionHint)}

        <div className="mt-8 divide-y divide-line">
          <Fact label={s.repo} value={`${repo.owner}/${repo.name}`} ok={s.okRepo} />
          <Fact
            label={s.runs}
            value={d.id ? `${d.id} (${s.kinds[d.kind]}${same ? ` ${same.version}` : ""})` : ""}
            ok={same && s.okPackage}
            button={openRun ? s.close : s.change}
            open={openRun}
            onClick={() => setOpenRun(!openRun)}
          >
            <fieldset className="min-w-0 space-y-4">
              <legend className="sr-only">{s.runs}</legend>
              {found.length > 0 && (
                <div>
                  {found.map((f) => (
                    <Option key={`${f.kind}:${f.id}`} on={!manual && same === f} pick={() => (setManual(false), set({ kind: f.kind, id: f.id }))}>
                      <span className="min-w-0 flex-1 truncate">{f.id}</span>
                      <span className="shrink-0 text-[13px] text-muted">
                        {s.kinds[f.kind]} {f.version}
                      </span>
                    </Option>
                  ))}
                  <Option on={manual} pick={() => (setManual(true), set({ id: "" }))}>
                    {s.other}
                  </Option>
                </div>
              )}
              {manual && (
                <>
                  <div className="flex rounded-xl bg-surface p-1">
                    {SUBMIT_KINDS.map((k) => (
                      <label key={k} className="flex-1 cursor-pointer rounded-lg px-2 py-2 text-center text-[14px] text-muted has-[:checked]:bg-line has-[:checked]:text-fg has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent">
                        <input type="radio" name="manual" value={k} checked={d.kind === k} onChange={() => set({ kind: k })} className="sr-only" />
                        {s.kinds[k]}
                      </label>
                    ))}
                  </div>
                  <div>
                    <input
                      aria-label={s.ids[d.kind]}
                      aria-invalid={errors?.id ? true : undefined}
                      aria-describedby={`${id}-id`}
                      autoComplete="off"
                      spellCheck={false}
                      value={d.id}
                      onChange={(e) => set({ id: e.target.value })}
                      placeholder={{ npm: "@me/my-mcp", pypi: "my-mcp", remote: "https://mcp.example.com/mcp" }[d.kind]}
                      className={`${field} py-3 text-[15px]`}
                    />
                    {note("id", s.idHints[d.kind])}
                  </div>
                </>
              )}
              {!manual && errors?.id && (
                <p role="alert" className="text-[12.5px] text-sev-high">
                  {errors.id}
                </p>
              )}
            </fieldset>
          </Fact>
          <Fact label={s.keyLabel} value={d.keys || <span className="text-muted">{s.noKeys}</span>} button={openKeys ? s.close : d.keys ? s.change : s.addKeys} open={openKeys} onClick={() => setOpenKeys(!openKeys)}>
            <input
              aria-label={s.keys}
              aria-invalid={errors?.keys ? true : undefined}
              aria-describedby={`${id}-keys`}
              autoComplete="off"
              spellCheck={false}
              value={d.keys}
              onChange={(e) => set({ keys: e.target.value })}
              placeholder="MY_API_KEY"
              className={`${field} py-3 text-[15px]`}
            />
            {note("keys", s.keysHint)}
          </Fact>
        </div>

        <div className="mt-8 space-y-4">
          {problem}
          <button disabled={pending} className={`${primary} w-full`}>
            {pending ? s.checking : state.update ? s.save : s.publish}
          </button>
          <p className="text-center text-[13px] text-muted">{s.laterRisk}</p>
        </div>
      </form>
    </div>
  );
}
