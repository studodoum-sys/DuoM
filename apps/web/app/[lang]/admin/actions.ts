"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getAccountsDb, getDb } from "@/db/client";
import { and, inArray } from "drizzle-orm";
import { items, user } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { revalidateCatalog } from "@/lib/catalog";
import { isAdmin } from "@/lib/permissions";

// Hide an item now (from a report), or bring it back. Hidden items leave lists, pages and the API; sync keeps the flag.
export async function setHidden(f: FormData) {
  const session = await getSession();
  if (!isAdmin(session?.user)) throw new Error("forbidden");
  const name = String(f.get("name") ?? "");
  const hide = f.get("hide") === "1";
  const db = await getDb();
  await db.update(items).set({ hiddenAt: hide ? new Date() : null }).where(eq(items.name, name));
  revalidateCatalog();
  revalidatePath("/admin");
}

// Mark an account as a maker, or back to a plain user. Only plain users and makers change here: admin roles never do.
export async function setMaker(f: FormData) {
  const session = await getSession();
  if (!isAdmin(session?.user)) throw new Error("forbidden");
  const id = String(f.get("id") ?? "");
  const db = await getAccountsDb();
  await db
    .update(user)
    .set({ role: f.get("maker") === "1" ? "maker" : "user", updatedAt: new Date() })
    .where(and(eq(user.id, id), inArray(user.role, ["user", "maker"])));
  revalidatePath("/admin");
}
