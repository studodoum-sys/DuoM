import { avatarUrl } from "./format.ts";

// Set on DuoM, so sign-in must not replace it: an uploaded picture, or "" for "no picture, show my first letter".
export const ownPicture = (image: string | null | undefined): image is string => image === "" || !!(avatarUrl(image) && image?.startsWith("/"));

// Uploads open on this day: announced on the privacy page first.
export const picturesOpen = () => Date.now() >= Date.parse("2027-01-08T00:00:00+09:00");

// What a change to an account through better-auth must leave alone. It merges the answer into the change, so a field has to
// come back as undefined: leaving it out kept it, and every Google or GitHub sign-in undid a name set in Settings (2026-12-31).
export function keepSettings(path: string | undefined, data: object) {
  if (path?.startsWith("/callback") && "email" in data) return { name: undefined, email: undefined, emailVerified: undefined };
  // The address of a picture is written by the upload only: with someone else's here, replacing it would delete their file.
  if (path === "/update-user" && "image" in data) return { image: undefined };
  return {};
}

// Always drawn anew: the file as sent can hold the place it was taken.
export async function square(body: Uint8Array) {
  const { default: sharp } = await import("sharp"); // only here: every page loads this module
  return new Uint8Array(await sharp(Buffer.from(body), { limitInputPixels: 4096 * 4096 }).rotate().resize(256, 256, { fit: "cover" }).webp({ quality: 82 }).toBuffer());
}
