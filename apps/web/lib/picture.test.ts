import assert from "node:assert/strict";
import { test } from "node:test";
import sharp from "sharp";
import { avatarUrl } from "./format.ts";
import { keepSettings, ownPicture, square } from "./picture-rules.ts";

const mine = `/icons/avatar-${"a1".repeat(16)}.webp`;

test("signing in with Google or GitHub keeps the name and address set on DuoM", () => {
  const fresh = { name: "Google Name", email: "other@gmail.com", emailVerified: true, image: "https://lh3.googleusercontent.com/a/new" };
  const saved = { ...fresh, ...keepSettings("/callback/google", fresh) };
  assert.deepEqual(saved, { name: undefined, email: undefined, emailVerified: undefined, image: fresh.image });
  // The address confirmed by the sign-in itself comes alone and must go through.
  assert.deepEqual(keepSettings("/callback/google", { emailVerified: true }), {});
});

test("the picture can't be set through the auth API, only by an upload", () => {
  assert.deepEqual({ ...{ name: "Me", image: mine }, ...keepSettings("/update-user", { name: "Me", image: mine }) }, { name: "Me", image: undefined });
  assert.deepEqual(keepSettings(undefined, { image: mine }), {});
});

test("only Google, GitHub and DuoM's own pictures are shown", () => {
  assert.equal(avatarUrl(mine), mine);
  assert.equal(avatarUrl(""), null);
  for (const bad of ["https://evil.example/x.png", "/icons/avatar-../../x.webp", `https://evil.example${mine}`, "/api/x"]) assert.equal(avatarUrl(bad), null, bad);
  assert.deepEqual([mine, "", null, "https://lh3.googleusercontent.com/a/x"].map(ownPicture), [true, true, false, false]);
});

test("a picture is stored as a small square without what the camera wrote into it", async () => {
  const photo = await sharp({ create: { width: 900, height: 600, channels: 3, background: "red" } }).withExif({ IFD3: { GPSLatitude: "37/1 33/1 0/1" }, IFD0: { Make: "Phone" } }).jpeg().toBuffer();
  assert.ok((await sharp(photo).metadata()).exif);
  const { width, height, format, exif } = await sharp(await square(photo)).metadata();
  assert.deepEqual({ width, height, format, exif }, { width: 256, height: 256, format: "webp", exif: undefined });
  await assert.rejects(square(new TextEncoder().encode("not a picture")));
});
