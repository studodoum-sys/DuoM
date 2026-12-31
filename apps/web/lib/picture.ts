import { randomBytes } from "node:crypto";
import { and, eq, or } from "drizzle-orm";
import { accountsDbNow, getAccountsDb } from "@/db/client";
import { account, user } from "@/db/schema";
import { deleteFile, putFile } from "./file-store";
import { ownPicture, square } from "./picture-rules";

export const dropPicture = async (image: string | null | undefined) => {
  if (image && ownPicture(image)) await deleteFile(image.replace("/icons/", "")).catch((e) => console.error("picture not deleted", String(e)));
};

// Sets an account's picture (null: none, its first letter shows) and deletes the uploaded one it had. Throws on a file that is no picture.
export async function setPicture(userId: string, body: Uint8Array | null) {
  let image = "";
  if (body) {
    const name = `avatar-${randomBytes(16).toString("hex")}.webp`;
    await putFile(name, await square(body), "image/webp");
    image = `/icons/${name}`;
  }
  const db = await getAccountsDb();
  const had = await db.transaction(async (tx) => {
    const [u] = await tx.select({ image: user.image }).from(user).where(eq(user.id, userId)).for("update");
    await tx.update(user).set({ image, updatedAt: new Date() }).where(eq(user.id, userId));
    return u?.image;
  });
  await dropPicture(had);
}

// For the sign-in, which would put the Google or GitHub picture back: the account's own one, if it has set one.
export async function keepPicture(providerId: string, accountId: string, email: string | null | undefined) {
  const rows = await accountsDbNow()
    .select({ image: user.image })
    .from(user)
    .leftJoin(account, eq(account.userId, user.id))
    .where(or(and(eq(account.providerId, providerId), eq(account.accountId, accountId)), eq(user.email, (email ?? "").toLowerCase())))
    .catch(() => []);
  const own = rows.find((r) => ownPicture(r.image));
  return own ? { image: own.image ?? undefined } : {};
}
