# UI motion, docs and API key flow Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Calm CSS micro-motion site-wide, a usable docs page (dark wrapping code blocks with copy, live TOC), and an API key flow that shows how to use the new key.
**Architecture:** CSS tokens + utility classes in `app/globals.css`; reuse the install `Code` component for every code block; one small client component for the docs TOC; the key form renders usage tabs from a pure `keySnippets(site, key)` function.
**Tech Stack:** Next.js 16 App Router, Tailwind v4, React 19. No new dependencies.
**Spec:** `docs/superpowers/specs/2026-12-04-ui-motion-docs-keys-design.md`

## Global Constraints
- No animation library. Durations 120–200ms, ease-out. Everything off under `prefers-reduced-motion: reduce`.
- No transitions on layout/size, nothing that delays navigation, no motion on list scroll.
- Copy stays English (site UI language).

## Review Focus
- Very long one-line commands in code blocks: must wrap, never overflow the card or show a scrollbar.
- Clipboard API unavailable (http on a LAN IP, old browser): copy must not throw; show "Press Ctrl+C" fallback by selecting the text.
- Docs opened at a hash (`/docs#api-keys`): TOC highlights that section on load.
- Key created then page re-rendered (revalidatePath): the one-time key must still be visible until the user leaves.
- Revoke clicked by mistake: needs a confirm step; the key is not revoked on cancel.

---

### Task 1: Dark native controls + motion tokens
**Files:** Modify `app/globals.css`
- [ ] Add `color-scheme: dark` on `html`, thin dark scrollbars (`scrollbar-color`, `scrollbar-width: thin`).
- [ ] Add `--ease-out`, `--dur-fast: 140ms`, `@keyframes fade-up` (4px, opacity) and classes `.fade-in`, `.press` (hover brightness, active scale .97), reduced-motion override.
- [ ] Verify: build passes; `/docs` shows no white scrollbar.

### Task 2: One copyable code block everywhere
**Files:** Modify `app/servers/[...name]/install-tabs.tsx` (`Code`, `Copy`), `app/docs/page.tsx` (`Block`)
**Interfaces:** Produces `Code({ text, label?, beforeCopy?, wrap? })`; docs `Block` renders `<Code wrap ...>`.
- [ ] `Code` gets `wrap` (pre-wrap + break-words, no overflow); copy button swaps to a check icon for 1.5s; clipboard failure selects the text and shows "Press Ctrl+C".
- [ ] Docs `Block` uses `Code wrap`. Verify: every docs block has a Copy button; long lines wrap.

### Task 3: Live docs TOC
**Files:** Create `app/docs/toc.tsx` (client), modify `app/docs/page.tsx`
**Interfaces:** `DocsToc({ items: [id: string, label: string][] })`
- [ ] IntersectionObserver marks the active section; indicator bar moves with `transform` transition; initial active = location.hash or first.
- [ ] Mobile: horizontal scrollable chip strip above the article.
- [ ] Docs content pass: fix stale statements found.

### Task 4: API key flow
**Files:** Create `lib/key-snippets.ts` + `lib/key-snippets.test.ts`; modify `app/account/keys/create-form.tsx`, `app/account/keys/page.tsx`
**Interfaces:** `keySnippets(site: string, key: string): { id: string; label: string; text: string }[]` — ids: claude-code, cursor, vscode, codex, cli, curl.
- [ ] Test: every snippet contains the key exactly once except codex (env var line) and cli (export line); none contains "duom_live_..." placeholder.
- [ ] Form: one-time key with Copy, warning, then tabs of snippets (Code component); "Done" button hides it.
- [ ] List: Created column; revoke asks confirm (client `confirm` via a small RevokeButton).
- [ ] Verify: create → copy → snippet tabs → revoke confirm → 401.
