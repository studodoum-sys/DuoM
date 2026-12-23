import { sql } from "drizzle-orm";
import type { Db } from "@/db/client";

// A sign-up whose code was never typed (address not confirmed, never signed in) must not keep its address: the password on it may be
// a stranger's, and Google/GitHub sign-in is refused while it is there. Whoever comes next with the address starts over.
export const dropUnfinished = (db: Db, email: string) =>
  db.execute(sql`delete from "user" u where u.email = ${email.toLowerCase()} and not u.email_verified
    and not exists (select 1 from session s where s.user_id = u.id)
    and not exists (select 1 from account a where a.user_id = u.id and a.provider_id <> 'credential')`);
