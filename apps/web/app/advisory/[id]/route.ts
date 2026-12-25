import { isGhsa, makerAdvisories } from "@/lib/maker-advisories";

// To the page of a security advisory: the maker's repository when only they published it, else OSV.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isGhsa(id)) return new Response("Not found", { status: 404 });
  const own = (await makerAdvisories().catch(() => [])).find((a) => a.id === id);
  return Response.redirect(own ? `https://github.com/${own.repo}/security/advisories/${own.id}` : `https://osv.dev/vulnerability/${id}`, 307);
}
