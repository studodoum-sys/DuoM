// The public address of this DUOM site: one variable for every example (docs, API keys page, legal pages).
// Unset, examples show a placeholder rather than a local address, so nobody copies a command that points at their own machine.
export const SITE = (process.env.NEXT_PUBLIC_SITE_URL || "https://<duom-site>").replace(/\/$/, "");

// Picture shown when a DuoM link is shared (Slack, Discord, X ...).
export const OG_IMAGE = { url: "/duom-og-2.png", width: 1200, height: 630, alt: "DuoM" };

// The DuoM plugin's page in Claude's directory (published 2026-12-17).
export const CLAUDE_PLUGIN_URL = "https://claude.ai/plugins/id/plugin_01RfcjikMUGDYvRnzXpgYLtY";

// A GHSA id goes through /advisory/<id>: some advisories are only on their maker's repository, where OSV has no page.
export const advisoryUrl = (id: string, base = "") => (id.startsWith("GHSA-") ? `${base}/advisory/${id}` : `https://osv.dev/vulnerability/${encodeURIComponent(id)}`);

// The GitHub Action by commit: the one its v1 tag points at. When v1 moves, change it here and in the four READMEs.
export const ACTION = "studodoum-sys/DuoM@73d5e61d2ed3af5bc0a6c62a1ae3bc2feb3d7a9d # v1";

// Where people write to the operator (footer, terms, privacy).
export const CONTACT_EMAIL = "studio.mcp.duom@gmail.com";
