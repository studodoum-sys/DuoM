export const NOTE_MAX = 500;

// The registry only lets the GitHub account <login> publish under io.github.<login>/, so that account signing in here is
// the maker (lib/auth.ts marks the servers). GitHub logins are letters, digits and hyphens: anything else gets no prefix
// (and never reaches LIKE).
export function makerPrefix(login?: string | null) {
  return login && /^[a-z0-9-]{1,39}$/i.test(login) ? `io.github.${login.toLowerCase()}/` : null;
}

// The maker's answer to the risk signals: plain text, trimmed, at most NOTE_MAX characters; empty clears it, too long is undefined.
export function cleanNote(v: unknown) {
  const s = String(v ?? "").replace(/\r\n?/g, "\n").trim();
  return s.length > NOTE_MAX ? undefined : s || null;
}
