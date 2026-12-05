// Plan §6: checked on the server at every entry point; hiding a button is not access control.
type U = { role?: string | null; githubLogin?: string | null } | null | undefined;

export const isAdmin = (u: U) => u?.role === "admin" || u?.role === "super_admin";
// Set by an admin (admin page). shortcut: a mark only for now; maker features (managing own items) come with maker accounts.
export const isMaker = (u: U) => u?.role === "maker";

// Makers can edit servers in their own GitHub namespace (io.github.<login>/…), which the registry verified.
// shortcut: domain namespaces (com.acme/…) need company domain verification (v0.4); until then only admins edit them.
export function canEditServer(u: U, serverName: string) {
  if (isAdmin(u)) return true;
  const login = u?.githubLogin?.toLowerCase();
  return !!login && serverName.toLowerCase().startsWith(`io.github.${login}/`);
}
