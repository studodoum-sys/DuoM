// Display formatting shared by server and client components.
// Formatters per language, made once: building Intl objects is slow and lists format hundreds of rows.
const cache = new Map<string, { compact: Intl.NumberFormat; num: Intl.NumberFormat; rel: Intl.RelativeTimeFormat }>();
function f(lang: string) {
  let x = cache.get(lang);
  if (!x) {
    x = {
      compact: new Intl.NumberFormat(lang, { notation: "compact", maximumFractionDigits: 1, useGrouping: "always" }),
      num: new Intl.NumberFormat(lang),
      rel: new Intl.RelativeTimeFormat(lang, { numeric: "auto" }),
    };
    cache.set(lang, x);
  }
  return x;
}
export const compact = (n: number, lang = "en") => f(lang).compact.format(n);
export const num = (n: number, lang = "en") => f(lang).num.format(n);

export function ago(d: Date, lang = "en") {
  const rel = f(lang).rel;
  const days = Math.round((new Date(d).getTime() - Date.now()) / 86_400_000);
  if (days > -1) return rel.format(0, "day");
  if (days > -30) return rel.format(days, "day");
  if (days > -365) return rel.format(Math.round(days / 30), "month");
  return rel.format(Math.round(days / 365), "year");
}

// Only same-site paths: `next` comes from the URL, so it must not send people off to another site.
// Parsed the way a browser does, which drops tabs and line breaks: "/<tab>/evil.example" is another site.
export const safeNext = (next?: string | null) => (next?.startsWith("/") && URL.canParse(next, "https://duom.invalid") && new URL(next, "https://duom.invalid").host === "duom.invalid" ? next : "/");

// The picture sign-in with Google or GitHub gave, or one uploaded to DuoM (lib/picture.ts). An account can name any address as its picture through the auth API, and
// a review would then send every reader's address there.
export const avatarUrl = (image?: string | null) => (image && /^(https:\/\/(avatars\.githubusercontent|lh\d\.googleusercontent)\.com\/|\/icons\/avatar-[a-f0-9]{32}\.webp$)/.test(image) ? image : null);

// "2026년 11월 12일" / "November 12, 2026": the exact day, shown next to the relative time.
const dates = new Map<string, Intl.DateTimeFormat>();
export function dateLong(d: Date, lang = "en") {
  let x = dates.get(lang);
  if (!x) dates.set(lang, (x = new Intl.DateTimeFormat(lang, { dateStyle: "long" })));
  return x.format(new Date(d));
}
