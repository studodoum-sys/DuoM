// Checks a review before it is saved. shortcut: a fixed word list is easy to get around and can't read context;
// reports and admin review (app/[lang]/admin) catch the rest. Grow the lists from what reports show.

// Korean: matched after dropping everything but Hangul, so "시 1 발" and "시.발" still match.
const KO = ["시발", "씨발", "씨빨", "시빨", "ㅅㅂ", "ㅆㅂ", "병신", "븅신", "ㅂㅅ", "개새끼", "개새기", "개색기", "개세끼", "좆", "존나", "졸라", "지랄", "닥쳐", "엿먹어", "썅", "니애미", "느금마", "애미", "애비", "개년", "창녀", "걸레년", "미친년", "미친놈", "꺼져", "새끼", "ㅗ"];
// Words that contain a listed one but are fine ("시발점" = starting point).
const KO_OK = ["시발점", "시발역", "졸라맨"];
// English: whole words only, so "class" or "assess" never match "ass".
const EN = ["fuck", "fucking", "fucker", "motherfucker", "shit", "bullshit", "bitch", "bastard", "asshole", "ass", "dick", "cunt", "pussy", "slut", "whore", "nigger", "nigga", "faggot", "retard", "retarded", "kys"];
const LINK = /https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|io|xyz|ru|cn|top|kr|co)\b/i;

export type Problem = "link" | "word";

export function moderate(text: string): Problem | null {
  if (LINK.test(text)) return "link";
  let ko = text.replace(/[^ㄱ-ㆎ가-힣]/g, "");
  for (const ok of KO_OK) ko = ko.split(ok).join("");
  if (KO.some((w) => ko.includes(w))) return "word";
  const words = text.toLowerCase().replace(/[^a-z\s]/g, "").split(/\s+/);
  if (words.some((w) => EN.includes(w))) return "word";
  return null;
}
