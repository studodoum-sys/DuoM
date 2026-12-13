import { fmt } from "./i18n/config";
import type { Dict } from "./i18n";
import { makerName } from "./skill-shelves";

// DuoM writes the rules and picks a stack's members (each member keeps its own maker), so those say so.
// Plain module: used by the server item page and the client card.
export const byline = (t: Dict, s: { type: string; ownerName: string }) =>
  s.type === "rule" ? fmt(t.card.writtenBy, { owner: s.ownerName }) : s.type === "stack" ? fmt(t.card.curatedBy, { owner: s.ownerName }) : fmt(t.card.by, { owner: s.type === "skill" ? makerName(s.ownerName) : s.ownerName });
