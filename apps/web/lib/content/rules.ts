// Rule templates: coding rules an agent reads from AGENTS.md (CLAUDE.md for Claude Code, GEMINI.md for Gemini CLI).
// Written by DUOM; `npx @duom/cli add rule/<id>` merges one into the project's file between duom markers.
export type Rule = { id: string; title: string; description: string; category: string; body: string };

export const RULES: Rule[] = [
  {
    id: "general",
    title: "General Agent Rules",
    description: "Baseline rules for any project: read before editing, small diffs, run the checks, never touch secrets.",
    category: "dev",
    body: `## Working rules
- Read the files you are about to change, and the code that calls them, before editing.
- Keep each change as small as the task allows. Do not reformat, rename or "clean up" code you were not asked to touch.
- Follow the patterns already in the codebase (naming, folder layout, error handling) instead of introducing new ones.
- Do not add a dependency for something a few lines or the standard library can do.
- After a change, run the project's checks (tests, type check, lint) and report the real result. If you could not run them, say so.
- Never print, commit or move secrets (.env files, keys, tokens). Do not read ~/.ssh or credential stores.
- Ask before anything destructive or hard to undo: deleting files, dropping data, force-pushing, changing CI or deploy config.
- When something is unclear, state your assumption in one line and continue; stop and ask only when a wrong guess would be costly.`,
  },
  {
    id: "nextjs",
    title: "Next.js (App Router)",
    description: "Rules for Next.js App Router projects: server components first, data fetching, caching, routing and env vars.",
    category: "dev",
    body: `## Next.js (App Router)
- Components are Server Components by default. Add "use client" only to the smallest component that needs state, effects or browser APIs.
- Fetch data in Server Components or route handlers, not in client effects. Never import server-only modules (DB, secrets) into client files.
- Use Server Actions for mutations from forms. Validate every action's input on the server; it is a public endpoint.
- Routes live in app/: page.tsx, layout.tsx, loading.tsx, error.tsx, route.ts. Keep route segments thin; put logic in lib/.
- Only NEXT_PUBLIC_* env vars reach the browser. Never prefix a secret with NEXT_PUBLIC_.
- Use next/link for navigation, next/image for images, and the Metadata API instead of hand-written <head> tags.
- Next.js changes between major versions. Check the version in package.json and its docs before using an API from memory.
- Run the build (next build) before calling a change done: it catches type and server/client boundary errors.`,
  },
  {
    id: "react",
    title: "React + Vite",
    description: "Rules for React single-page apps built with Vite: components, state, effects, and accessibility.",
    category: "dev",
    body: `## React + Vite
- Function components and hooks only. One component per file once it is reused or passes ~150 lines.
- Derive values during render instead of copying props into state. Reach for useEffect only to sync with something outside React.
- Keep state as close as possible to where it is used; lift it only when two siblings need it.
- Lists need stable keys from the data, never the array index when items can move.
- Use semantic HTML (button, label, nav) and keep everything usable by keyboard.
- Env vars exposed to the app must start with VITE_ and are public. Keep secrets on a server.
- Run the type check and the tests before calling a change done.`,
  },
  {
    id: "typescript",
    title: "TypeScript",
    description: "Strict TypeScript rules: no any, types at boundaries, narrow unknown input, and keep types close to use.",
    category: "dev",
    body: `## TypeScript
- Keep "strict": true. Do not add any, @ts-ignore or non-null assertions (!) to silence an error; fix the type instead.
- Data from outside (HTTP, files, env, JSON.parse) is unknown until validated, e.g. with zod.
- Prefer type inference inside functions; write explicit types on exported functions and module boundaries.
- Use union types and narrowing instead of enums and type casts.
- Run tsc --noEmit (or the project's type-check script) after each change.`,
  },
  {
    id: "python",
    title: "Python",
    description: "Rules for Python projects: virtual environments, type hints, pathlib, tests with pytest, and no bare except.",
    category: "dev",
    body: `## Python
- Use the project's environment tool (uv, poetry or venv) and add dependencies through it, never with a global pip install.
- Add type hints to function signatures. Use pathlib for paths and f-strings for formatting.
- Catch specific exceptions; never use a bare except: or swallow errors silently.
- Do not put secrets in code; read them from environment variables.
- Write tests with pytest next to the change, and run them (plus the linter, e.g. ruff) before calling it done.`,
  },
  {
    id: "fastapi",
    title: "FastAPI",
    description: "Rules for FastAPI services: Pydantic models, dependencies, async I/O, and safe error responses.",
    category: "dev",
    body: `## FastAPI
- Define request and response bodies as Pydantic models; never return raw ORM objects.
- Share DB sessions, auth and settings through Depends(), not globals.
- Use async def only when everything inside awaits; blocking calls go in plain def handlers or a thread pool.
- Raise HTTPException with a clear status code; do not leak stack traces or internal errors to clients.
- Keep settings in a pydantic-settings class loaded from the environment.
- Test endpoints with TestClient or httpx.AsyncClient.`,
  },
  {
    id: "supabase",
    title: "Supabase",
    description: "Rules for apps on Supabase: row level security on every table, keys, migrations and generated types.",
    category: "database",
    body: `## Supabase
- Every table in an exposed schema has row level security enabled with explicit policies. No table ships without RLS.
- The anon key is public and is fine in the browser. The service_role key bypasses RLS: server only, never in client code or NEXT_PUBLIC_ vars.
- Change the schema with migrations (supabase migration new), not by hand in the dashboard, so every environment matches.
- Regenerate types after a schema change (supabase gen types) and use them in queries.
- Use the SSR helpers for auth cookies in server code; do not trust a user id sent by the client.`,
  },
  {
    id: "go",
    title: "Go",
    description: "Rules for Go projects: gofmt, small interfaces, wrapped errors, context everywhere, and table tests.",
    category: "dev",
    body: `## Go
- Code is gofmt'd and passes go vet. Keep packages small and named for what they provide.
- Handle every error; wrap with fmt.Errorf("doing x: %w", err) so the cause stays checkable.
- Pass context.Context as the first argument to anything that does I/O, and respect cancellation.
- Accept interfaces, return concrete types; define interfaces where they are used.
- Write table-driven tests and run go test ./... before calling a change done.`,
  },
];
