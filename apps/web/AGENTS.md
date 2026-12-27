<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Borders (DuoM design)

- Separate with space, then a heading, then the surface tone (`bg-surface`), then one hairline. An outlined box is the last resort.
- Sponsors go in `SponsorBand` (`lib/sponsors.ts`) only: labelled, between sections of the home page and the skills tab. Never in a list, on /check or on an item's page, and never tied to order, signals or badges.
- Outlined boxes only for text fields and the MCP cards (owner, 2026-12-23: `border-fg/20`). The risk signals are a heading over a hairline like the rest of the sidebar. Never a box inside a box.
- Buttons use the `btn` classes in globals.css (`btn-main`, `btn-soft`, `btn-quiet`, `btn-danger`; `btn-sm`, `btn-lg`), filters and tabs use `chip`, text fields `rounded-field`: no hand-made button styles. `--radius-btn` sets the shape of all of them, except the sign-in button: a pill everywhere (`btn-pill`, the owner's choice, 2026-12-27).
- Buttons: filled (`bg-accent`) for the one main action, the surface tone (`bg-surface`, no outline) for secondary ones, plain text for the rest. Danger uses the red tint, never an outline. Outlined pills only for menus that open (language).
- States (connected, you, author, maker) are quiet text, never a bordered chip: something that cannot be clicked must not look clickable.
- Page titles use `page-title` (one size and weight). A page starts at the left edge of the page column: a list or a form that needs explaining uses `Split` (app/split.tsx), what the page is on the left, the content on the right. Only one-action pages (submit, not found) and the home page's first screen (owner, 2026-12-27) are centered. Sign-in, sign-up and forgotten password use `AuthFrame` (app/auth-frame.tsx).
- Don't put a section's content into big filled boxes either (owner, 2026-12-23): text and pictures stand on the page itself, like the four kinds on the home page.
- Color only for risk signals and the red count on the bell; ratings are white and grey.

## Motion (DuoM design)

- Make what is already on the page move softly: a picture that rises under the pointer, a panel that opens and goes down again. Use `ease-soft`, 600 to 700 ms. No invented effects: a passing light, a flying icon and a picture made of dots were turned down (owner, 2026-12-23).
- The site moves less when the system asks for it. What the owner wants to move for everyone carries the class `moves` (globals.css). Test motion with Playwright `reducedMotion: "reduce"` too: that is what the owner sees.
