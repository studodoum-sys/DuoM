import { getDb, flush } from "@/db/client";
import { revalidateCatalog } from "@/lib/catalog";
import { authorized } from "@/lib/internal-auth";
import { syncRegistry } from "@/lib/sync";

export async function POST(req: Request) {
  if (!authorized(req)) return Response.json({ error: "unauthorized" }, { status: 401 });
  try {
    const result = await syncRegistry(await getDb(), new URL(req.url).searchParams.has("full"));
    revalidateCatalog();
    await flush();
    return Response.json(result);
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 502 });
  }
}
