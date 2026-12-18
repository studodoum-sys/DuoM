// A URL segment as text. A malformed one (stray "%") stays as it is: no item has that name, so the caller's 404 path runs instead of a crash.
export function decodeSegment(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}
