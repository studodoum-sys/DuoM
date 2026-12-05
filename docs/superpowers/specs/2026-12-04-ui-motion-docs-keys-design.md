# UI pass: calm motion, docs, API key flow (approved 2026-12-04)

## Why
The user found the site stiff (almost no motion), the docs code blocks ugly (white native scrollbar, no copy),
the docs sidebar passive, and API key creation too bare to use without guessing.

## Approaches
- **A. Calm micro-motion, CSS only (picked by the user).** Fast (~150ms) hover/press feedback, short fade-in of
  new content, copy → check icon, docs TOC that highlights the current section with a sliding bar. Light, fits a
  security tool, no new dependency.
- B. Expressive motion with Framer Motion (scroll reveals, slide transitions, success celebration). Rejected:
  heavier, risks scroll performance on the 50K-row list, tiring in a daily tool.

## Goals
1. Native controls dark site-wide (`color-scheme: dark`): no white scrollbars. Docs code blocks wrap instead of
   scrolling sideways, and every docs code block gets a copy button (reuse the install `Code` component).
2. Motion tokens in globals.css; hover/press on buttons, chips, cards; fade-in on list/page content; copy button
   icon swap. All off under `prefers-reduced-motion`.
3. Docs sidebar: active section highlighted with a moving indicator (IntersectionObserver), also usable on mobile
   (a horizontal "On this page" strip). Docs content re-checked for wrong or stale statements.
4. API keys: copy button on the one-time key, then usage tabs with the new key filled in (Claude Code, Cursor,
   VS Code, Codex, CLI, curl); revoke asks to confirm; list shows created date; clearer empty/limits text.

## Non-goals / anti-goals
- No animation library, no scroll-jacking, no celebration effects.
- No new key features (scopes, usage graphs, rename).
- Motion must never delay a click: no transition on layout or on the 50K list's scroll.

## Left to the builder
Exact durations/easings within the calm range; icon drawing; wording.
