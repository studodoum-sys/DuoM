// The public address of this DUOM site: one variable for every example (docs, API keys page, legal pages).
// Unset, examples show a placeholder rather than a local address, so nobody copies a command that points at their own machine.
export const SITE = (process.env.NEXT_PUBLIC_SITE_URL || "https://<duom-site>").replace(/\/$/, "");

// Where people write to the operator (footer, terms, privacy).
export const CONTACT_EMAIL = "studo.doum@gmail.com";
