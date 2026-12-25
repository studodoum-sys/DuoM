// The public address of this DUOM site: one variable for every example (docs, API keys page, legal pages).
// Unset, examples show a placeholder rather than a local address, so nobody copies a command that points at their own machine.
export const SITE = (process.env.NEXT_PUBLIC_SITE_URL || "https://<duom-site>").replace(/\/$/, "");

// Picture shown when a DuoM link is shared (Slack, Discord, X ...).
export const OG_IMAGE = { url: "/duom-og-2.png", width: 1200, height: 630, alt: "DuoM" };

// The DuoM plugin's page in Claude's directory (published 2026-12-17).
export const CLAUDE_PLUGIN_URL = "https://claude.ai/plugins/id/plugin_01RfcjikMUGDYvRnzXpgYLtY";

// A GHSA id goes through /advisory/<id>: some advisories are only on their maker's repository, where OSV has no page.
export const advisoryUrl = (id: string, base = "") => (id.startsWith("GHSA-") ? `${base}/advisory/${id}` : `https://osv.dev/vulnerability/${encodeURIComponent(id)}`);

// Where people write to the operator (footer, terms, privacy).
export const CONTACT_EMAIL = "studio.mcp.duom@gmail.com";
