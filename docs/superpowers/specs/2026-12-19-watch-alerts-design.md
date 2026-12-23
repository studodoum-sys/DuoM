# Watch alerts: email when a watched MCP server gets a new advisory or falls a major version behind

## Why

DuoM is used once and forgotten: a check answers today's question and gives no reason to come back. Alerts turn a
check into something that keeps working: the user picks the servers they use, and DuoM writes only when one of them
needs attention. It is also the first real reason to sign in (8 accounts today).

## Goals

- From the /check results, one button watches every server in the pasted config. A button on each server page watches one.
- Once a day, after the catalog jobs, DuoM emails each watcher whose servers changed: at most one email per person per day.
- Two triggers only:
  1. **New advisory**: the version the registry installs gets an advisory ID it did not have at the last email (or at watch time).
  2. **Major version behind**: the registry installs a version whose major is lower than the newest npm/PyPI release, and that newest major is higher than at the last email.
- Settings page lists watched servers with remove buttons; every email has "manage" and one-click "stop all" links.
- Email in the language the user watched from (en, ko, ja, zh), in the same frame as the sign-up code email, with the new logo.

## Non-goals (v1)

- The version pinned in the user's own config. v1 watches the registry entry (what a fresh install gets), which is what the server page and the research show. A pinned older version is a later step.
- Mail to makers (the 30-day step-up promise). The same sender and table shape will carry it later.
- Skills, rules and stacks. MCP servers only.
- Instant alerts; a weekly digest.

## Anti-goals

- Storing anything from the pasted config besides the server names the user chose to watch. The config text, keys, env and headers never leave the browser, as /check promises today.
- Mail about something the user already saw: watching a server sets the baseline to its current state, so the first email is about a change that happened after.
- More than one email a day to a person, or mail about an advisory going away, a minor release, or a signal change.
- Any paid service. Resend's free plan is 100 emails a day: the sender stops at 90 and the rest wait for the next day.

## Constraints

- Privacy policy change with 7 days' notice (the policy promises it). The notice and a changelog entry go live first; the watch buttons appear on the effective date.
- Cloud Run request limit 300 s; the free databases are slow on writes. Work in batches, called until `remaining` is 0, like the other jobs.
- Every UI string in en, ko, ja, zh. No emoji. Quiet text and hairlines (apps/web/AGENTS.md); color only for severity.
- TypeScript strict, zod at boundaries, a test for the new logic.

## Approaches

| | How | Trade-off |
|---|---|---|
| **A. Daily diff after the jobs (picked)** | One step at the end of the daily workflow compares each watched server's current state with what was last emailed, and sends one email per person. | Up to a day late (03:00 KST run). New code in one place; duplicates impossible by construction. |
| B. Send where data changes | The sync and vulns jobs send as they write. | Faster, but code in several jobs and several emails a day. |
| C. Site only, no email | Show changes on a "watched" page. | Easiest, but the user has to come back to see it, which is the problem. |

The user picked the triggers (advisory + major behind) and the /check "watch all" entry point; A was my recommendation, accepted with "설계 문서 써줘".

## Design

### Data (accounts database, next to `user`)

`watches`: `user_id` (fk user, on delete cascade), `item_name`, `lang` (locale of the page the watch was made from),
`created_at`, `sent_key` (the state last emailed or seen at watch time), `sent_at`. Primary key `(user_id, item_name)`.

### State of a watched server

`watchKey(item, newest)` → string, e.g. `adv:GHSA-1,GHSA-2|major:3`.
- `adv`: sorted advisory IDs from the item's `code.known-vuln` signal (the version the registry installs).
- `major`: the newest release's major when it is higher than the installed version's major, else empty. Newest release from npm/PyPI, fetched once per distinct package per run (watched packages only).

`changes(oldKey, newKey)` → the triggers that fired: advisory IDs in new not in old; a major in new that is higher than in old. Nothing else fires. Both are pure functions with tests.

### Flow

1. **Watch**: `/check` results show "Watch these N servers" (only servers DuoM lists). Not signed in → sign in, then back to the results with the watch added (names carried in the `next` URL, no server storage before sign-in). Server pages get a "Watch" / "Watching" toggle. Creating a watch stores `sent_key = watchKey(now)`.
2. **Daily run**: the workflow calls `POST /api/internal/watch-mail` (SYNC_SECRET) after `revalidate`. It reads watches, computes keys, groups changes per user, sends one email per user, then updates `sent_key`/`sent_at` for the rows it mailed. Answers `{ remaining }`; the workflow drains it like other jobs. Stops at 90 emails a day.
3. **Email**: subject "DuoM: N watched servers changed". One block per server (name, package@version, the change in one sentence with severity color, link to the server page). Footer line "only new advisories or major version gaps, at most once a day", then "Manage watched servers" and "Stop all emails" links.
4. **Stop**: "Stop all" is a signed link (HMAC with the auth secret, user id + purpose) that deletes the user's watches without signing in, and shows a confirmation page. "Manage" goes to Settings.
5. **Settings**: a "Watched servers" section with each server and a remove button.

### Mail frame

Reuse `codeMailHtml`'s frame; swap the header image for the new logo (`duom-logo-white.png` on the dark band), which also updates the sign-up code email.

### Release order

1. Build behind a flag (`WATCH_ENABLED` unset → no buttons, endpoint is a no-op).
2. Privacy policy + changelog notice with an effective date 7 days later.
3. On that date set the flag and add the workflow step.

## Calls made while writing this (check these)

- Only servers with an npm or PyPI package can be watched in v1: remote-only servers have no version to fall behind and no advisory lookup, so a watch would never fire. Their rows on /check say why there is no button.
- A watched server that is hidden or removed from the catalog is skipped silently; its watch stays until the user removes it.
- Watches live in the accounts database so deleting an account deletes them.
- The new logo in the mail frame also changes the existing sign-up code email (asked for: "새 로고로 맞추고").

## Left to the builder

- Exact component split, file names, the signed-link format, and how the sign-in redirect carries the names.
- Batch size for the endpoint.
- Wording, within the mockup (duom-study/mock/watch-mail.html) and the rules above.

## Added for 2027-01-02: new behavior, and the version in the config

- A release that starts doing something new is a third reason for an email (`news()` in `lib/changes.ts`): a new high or medium signal, a publisher who could not publish before, lost provenance, something new at install time, the first run/delete/eval/request, an address of another site, a program that is not housekeeping. Not: newly written files, and tools that gained something the server already did.
- Measured 2026-12-23 on 80 popular npm servers, 30 days apart: 20 would have caused an email. In 3 of 10 checked addresses the code only links to it, so the text says "new address", never "contacts".
- The older side is the release the user knows (`seen` in `sentKey`): the newest one when they started watching, then the one last emailed. A release with nothing new does not move it, so small steps add up.
- `watches.version` is the version pinned in the config pasted into /check, kept only when it is of the watched package; advisories and majors are then about that version (OSV is asked directly). null: the registry's version, as before. Pressing Watch again after a new check replaces it.
