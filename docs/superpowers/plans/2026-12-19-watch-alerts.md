# Watch Alerts Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Signed-in users watch MCP servers from /check or a server page and get at most one email a day when a watched server gets a new advisory or falls a major version behind.

**Architecture:** A `watches` table in the accounts database holds (user, server, lang, last emailed state). Pure functions turn a server's stored signals plus its newest release into a state key and compare keys. A secret-protected endpoint, called by the daily workflow after `revalidate`, diffs every watch and sends one email per user through the existing `sendMail`.

**Tech Stack:** Next.js 16 (app router, server actions), drizzle (Postgres), Resend via `lib/mail.ts`, node:test.

**Spec:** `docs/superpowers/specs/2026-12-19-watch-alerts-design.md`

## Global Constraints

- Every UI and email string in en, ko, ja, zh. No emoji. Quiet text and hairlines; color only for severity (apps/web/AGENTS.md).
- TypeScript strict: no `any`, `@ts-ignore` or `!`; zod for request bodies; `npx tsc --noEmit` and `npm test` after each task.
- Feature flag `WATCH_ENABLED` (env, "1" = on). Unset: no watch buttons, actions refuse, endpoint answers `{ remaining: 0, sent: 0 }`.
- Store only server names the user chose, plus `lang`. Never the pasted config.
- At most one email per user per day; at most 90 emails per day in total.
- Only items with type `mcp`, listed, with an npm or PyPI package, can be watched.
- Migrations: generate with drizzle-kit, apply to both databases (accounts first via drizzle-kit, main via the session-port script used for 0020).

## Review Focus

1. A mail scanner opening the "stop all" link must not unsubscribe: the link opens a page with a button; deletion is a POST.
2. Watching a server that already has an advisory must not email about it: baseline `sent_key` is set at watch time.
3. A newest-release lookup that fails (null) must not fire "major behind" nor erase a previous major from the key: keep the old major when the lookup fails.
4. A user with 0 changed servers gets no email, and their `sent_key` rows are left untouched.
5. `/check?watch=` with names DuoM does not list, or more than 50 names, watches only the valid ones (max 50).

---

### Task 1: Table and state logic

**Files:**
- Modify: `apps/web/db/schema.ts` (add `watches`)
- Create: `apps/web/drizzle/0022_watches.sql` (generated)
- Create: `apps/web/lib/watch.ts`
- Test: `apps/web/lib/watch.test.ts`

**Interfaces:**
- Produces: `watches` table: `userId` text fk user cascade, `itemName` text, `lang` text, `createdAt` timestamptz default now, `sentKey` text not null, `sentAt` timestamptz null; primary key (userId, itemName).
- Produces: `watchKey(signals: { ruleId: string; evidence: string }[] | null, installed: string | null, newest: string | null, previous?: string): string` → `"adv:<sorted ids comma>|major:<n or empty>"`. Advisory IDs come from the `code.known-vuln` evidence after `": "` (drop a trailing ` +N`). `major` = newest major when it is greater than installed major; when `newest` is null, reuse the `major` part of `previous`.
- Produces: `changes(oldKey: string, newKey: string): { advisories: string[]; major: number | null }` — advisories in new not in old; major when new major > old major (empty counts as 0).
- Produces: `installedPackage(serverJson): { type: "npm" | "pypi"; id: string; version: string } | null` — first npm/pypi package with a version.

- [ ] **Step 1: Write the failing tests** in `lib/watch.test.ts`:
```ts
test("key lists advisory ids and the newer major", () => {
  assert.equal(watchKey([{ ruleId: "code.known-vuln", evidence: "a@1.0.0: GHSA-2, GHSA-1" }], "1.0.0", "3.1.0"), "adv:GHSA-1,GHSA-2|major:3");
  assert.equal(watchKey(null, "1.0.0", "1.4.0"), "adv:|major:");
  assert.equal(watchKey(null, "1.0.0", null, "adv:|major:2"), "adv:|major:2"); // failed lookup keeps the old major
});
test("only new advisories and a higher major fire", () => {
  assert.deepEqual(changes("adv:GHSA-1|major:", "adv:GHSA-1,GHSA-2|major:"), { advisories: ["GHSA-2"], major: null });
  assert.deepEqual(changes("adv:GHSA-1|major:2", "adv:|major:2"), { advisories: [], major: null });
  assert.deepEqual(changes("adv:|major:2", "adv:|major:3"), { advisories: [], major: 3 });
});
```
- [ ] **Step 2:** `npm test` → FAIL (module missing).
- [ ] **Step 3:** Implement `lib/watch.ts` and the `watches` table; `npx drizzle-kit generate --name watches`.
- [ ] **Step 4:** `npm test` and `npx tsc --noEmit` → pass.
- [ ] **Step 5:** Apply the migration to both databases; commit.

### Task 2: Watching (server actions)

**Files:**
- Create: `apps/web/app/watch-actions.ts`
- Modify: `apps/web/lib/i18n/{en,ko,ja,zh}.ts` (new `watch` block)

**Interfaces:**
- Consumes: `watches`, `watchKey`, `installedPackage`, `newerRelease` (lib/latest.ts), `getSession`, `getItems` (lib/catalog.ts).
- Produces: `watchEnabled(): boolean`; `watchServers(names: string[], lang: string): Promise<{ added: number } | { error: "signIn" | "off" }>` (max 50 names, filters to watchable items, upsert ignoring existing rows, baseline `sentKey`); `unwatch(name: string): Promise<void>`; `watchedNames(): Promise<string[]>`.

- [ ] Implement, `tsc`, commit.

### Task 3: Buttons and settings

**Files:**
- Modify: `apps/web/app/[lang]/check/checker.tsx` (after the results heading: "Watch these N servers" for watchable results; not signed in → link to `/sign-in?next=/check?watch=<names>`)
- Modify: `apps/web/app/[lang]/check/page.tsx` (when `?watch=` is present and signed in: a line "Watch these N servers?" with one button)
- Create: `apps/web/app/watch-button.tsx` (client toggle used on the server page)
- Modify: `apps/web/app/[lang]/servers/[...name]/page.tsx` (toggle under the install block, only when watchable and the flag is on)
- Modify: `apps/web/app/[lang]/account/page.tsx` (a "Watched servers" Row with remove buttons)

- [ ] Implement; build; screenshot /check, a server page and settings at 1440 and 390 with `WATCH_ENABLED=1` locally; commit.

### Task 4: Email and the daily endpoint

**Files:**
- Modify: `apps/web/lib/mail.ts` (frame header uses `duom-logo-white.png`, width 140 height 36; extract the frame so both emails share it; add `watchMailHtml`)
- Create: `apps/web/app/api/internal/watch-mail/route.ts`
- Create: `apps/web/lib/watch-link.ts` (`stopToken(userId): string`, `readStopToken(t): string | null`, HMAC-SHA256 with `BETTER_AUTH_SECRET`, purpose "watch-stop")
- Create: `apps/web/app/[lang]/watch/stop/page.tsx` (page with one "Stop all emails" button; a server action deletes the user's watches)
- Test: `apps/web/lib/watch-link.test.ts`

**Interfaces:**
- Consumes: everything above, `sendMail`, `authorized`.
- Produces: `POST /api/internal/watch-mail` → `{ sent: number, remaining: number }`. Per call: up to 25 users; skip users with `sentAt` today; stop at 90 sent today; update only mailed rows.

- [ ] **Step 1: Test** `readStopToken(stopToken("u1")) === "u1"`, a tampered token → null.
- [ ] Implement; test the endpoint locally against a watch on a server with a known advisory (set its `sentKey` to `"adv:|major:"`), mail goes to the studio address; commit.

### Task 5: Workflow, policy and notice

**Files:**
- Modify: `.github/workflows/jobs.yml` (after `site revalidate`: `drain watch-mail`)
- Modify: `apps/web/app/[lang]/privacy/*` (watched server names and their language are stored until removed; used only to send the alert emails), effective date 7 days after deploy
- Modify: `apps/web/lib/changelog.ts` (notice entry)

- [ ] Deploy with the flag off; after 7 days set `WATCH_ENABLED=1` on Cloud Run.
