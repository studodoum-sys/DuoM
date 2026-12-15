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
  {
    id: "tailwind",
    title: "Tailwind CSS",
    description: "Rules for Tailwind CSS: design tokens over one-off values, full class names, mobile first, and no duplicated class lists.",
    category: "design",
    body: `## Tailwind CSS
- Check the major version in package.json first. Version 4 is configured in CSS (@import "tailwindcss" and @theme); version 3 uses tailwind.config.js. Do not mix the two.
- Use the project's theme tokens for color, spacing and type. An arbitrary value like w-[437px] needs a reason; a value used twice belongs in the theme.
- Write full class names. Tailwind only finds complete strings in the source, so \`bg-\${color}-500\` produces no CSS; map the value to a full class instead.
- Design for the smallest screen first, then add sm:, md: and lg: for larger ones.
- When the same class list repeats, extract a component, not an @apply rule.
- Keep a visible focus style (focus-visible:) on everything that can be clicked, and check dark mode if the project has it.`,
  },
  {
    id: "accessibility",
    title: "Web Accessibility",
    description: "Rules for accessible web UI: semantic HTML, keyboard use, labels, contrast, focus and reduced motion (WCAG 2.2 AA).",
    category: "design",
    body: `## Web accessibility (WCAG 2.2 AA)
- Use the right element first: button for actions, a for navigation, label for fields. Add ARIA only when no HTML element does the job.
- Everything works with the keyboard alone, in a sensible order, with a visible focus indicator.
- Every input has a label that stays visible; a placeholder is not a label. Connect error text with aria-describedby.
- Text contrast is at least 4.5:1 (3:1 for large text). Never show state by color alone.
- Images that carry meaning have alt text; decorative ones have alt="".
- A dialog moves focus inside when it opens, keeps it there, closes on Escape and returns focus to where it was.
- Respect prefers-reduced-motion, and keep tap targets at least 24 by 24 CSS pixels.
- Test with the keyboard and a checker such as axe. A clean report does not prove the page is usable.`,
  },
  {
    id: "testing",
    title: "Testing",
    description: "Rules for tests that catch real bugs: test behavior, reproduce the bug first, keep tests independent, and never weaken a test to pass.",
    category: "dev",
    body: `## Testing
- Test what the code does for its caller, not how it does it inside. A refactor should not break tests.
- For a bug, write the failing test first, see it fail for the right reason, then fix the code.
- Never delete, skip or loosen a test to make the suite pass. If the test is wrong, say why before changing it.
- Cover the edges that break in practice: empty input, one item, many items, invalid input, and the failure path.
- Tests do not depend on each other, on their order, on the real clock or on the network.
- Mock only what you do not control (network, time, payment APIs). Do not mock the code being tested.
- Wait for a condition, never for a fixed number of milliseconds.
- Run the tests and report the real result, including the ones that fail.`,
  },
  {
    id: "security",
    title: "Secure Coding",
    description: "Security rules for any web app: validate input, parameterized queries, server-side authorization, secrets, and safe dependencies.",
    category: "security",
    body: `## Secure coding
- Treat everything from outside as hostile: request bodies, query strings, headers, files, webhooks and model output. Validate it on the server.
- Use parameterized queries or the ORM. Never build SQL, shell commands or file paths by joining user input.
- Check permission on the server for every request, for that exact record. Hiding a button is not access control.
- Escape output. Do not use innerHTML, dangerouslySetInnerHTML or v-html with content a user can influence.
- Secrets live in environment variables or a secret manager, never in code, logs, error messages or the browser bundle.
- Hash passwords with argon2id or bcrypt, or better, use the project's auth library. Do not write your own crypto.
- When the server fetches a URL a user gave, block private and internal addresses.
- Verify webhook signatures, and rate limit sign-in, sign-up and anything that costs money.
- Before adding a package, check that the name is right and that it is maintained.`,
  },
  {
    id: "git",
    title: "Git + Pull Requests",
    description: "Rules for commits and pull requests: one purpose per change, clear messages, no secrets, and no rewriting shared history.",
    category: "dev",
    body: `## Git and pull requests
- One purpose per commit and per pull request. Do not mix a refactor with a behavior change.
- Look at git status and git diff before committing. Stage the files you meant to change, not everything.
- The subject line says what changes, in under about 70 characters. The body says why. Follow the style already in git log.
- Never commit .env files, keys, build output or large binaries. If a secret was pushed, it must be revoked; deleting the commit is not enough.
- Do not force-push a shared branch, rewrite published history or skip hooks with --no-verify unless the user asked for it.
- Commit, push or open a pull request only when the user asked for it.
- A pull request says what changed, why, how it was tested, and what a reviewer should look at first.`,
  },
  {
    id: "postgres",
    title: "PostgreSQL",
    description: "Rules for PostgreSQL: column types, constraints, indexes, safe migrations on live tables, and reading query plans.",
    category: "database",
    body: `## PostgreSQL
- Use timestamptz for moments in time, text over varchar(n) unless a limit is a real rule, numeric for money, and bigint identity or uuid for keys.
- Let the database enforce the rules: NOT NULL, UNIQUE, CHECK and foreign keys.
- Postgres does not index foreign key columns by itself. Add an index when you join on them or delete from the parent table.
- Change the schema only through migrations. On a live table, use CREATE INDEX CONCURRENTLY (outside a transaction), and add a foreign key or check as NOT VALID, then VALIDATE it.
- Remove or rename a column in two releases: first stop using it, then drop it.
- Parameterize every query. Select the columns you need, not *.
- Before optimizing, run EXPLAIN (ANALYZE, BUFFERS) on realistic data. ANALYZE really runs the statement, so wrap a write in a transaction and roll it back.
- Page through large lists by key (WHERE id > $1 ORDER BY id LIMIT n), not with a large OFFSET.
- Keep transactions short, and use a connection pooler with serverless functions.`,
  },
  {
    id: "docker",
    title: "Docker",
    description: "Rules for Docker images and Compose: small multi-stage builds, pinned base images, non-root users, and no secrets in layers.",
    category: "cloud",
    body: `## Docker
- Build in stages: compile in one, copy only the result into a small runtime image.
- Pin the base image to a specific version, never latest.
- Copy the lockfile and install dependencies before copying the source, so a code change does not reinstall everything.
- Keep .dockerignore up to date: .git, node_modules, .env files, build output.
- Run as a non-root user.
- Never put a secret in ARG, ENV or COPY; it stays in the image. Use build secrets (RUN --mount=type=secret) and runtime variables.
- Use the exec form, CMD ["node", "server.js"], so the process receives stop signals.
- In Compose, put data in named volumes and use a healthcheck with depends_on: condition: service_healthy.
- Do not run docker system prune, docker compose down -v or docker volume rm without asking. They delete data.`,
  },
  {
    id: "vue",
    title: "Vue 3",
    description: "Rules for Vue 3: script setup with TypeScript, computed over watchers, typed props and emits, composables and Pinia.",
    category: "dev",
    body: `## Vue 3
- Use single-file components with <script setup lang="ts"> and the Composition API. Do not add Options API code to new files.
- Type props and emits: defineProps<{ ... }>() and defineEmits<{ ... }>(). Never change a prop; emit an event, or use defineModel (3.4 and later) for two-way binding.
- Use computed for derived values. Use watch only for side effects such as a request or storage.
- Prefer ref for state. Destructuring a reactive object or a store loses reactivity; use toRefs or storeToRefs.
- Put shared logic in composables named useSomething, and clean up timers and listeners in onUnmounted.
- Give v-for a stable :key from the data, and do not put v-if on the same element as v-for.
- Use Pinia for state many pages share; keep the rest local.
- Run vue-tsc and the tests before calling a change done.`,
  },
  {
    id: "svelte",
    title: "Svelte 5 + SvelteKit",
    description: "Rules for Svelte 5 and SvelteKit: runes, derived state over effects, load functions, form actions and server-only modules.",
    category: "dev",
    body: `## Svelte 5 + SvelteKit
- Use runes in new code: $state, $derived, $props. Do not write export let or $: in a Svelte 5 component.
- Compute with $derived. Use $effect only to sync with something outside Svelte, never to set other state.
- Event handlers are attributes: onclick={fn}, not on:click. Pass callbacks as props instead of createEventDispatcher.
- Use snippets and {@render} instead of slots.
- Load data in +page.server.ts when it needs secrets or the database, and in +page.ts when it can also run in the browser.
- Change data with form actions and use:enhance, so forms work before JavaScript loads. Validate on the server.
- Keep secrets in $env/static/private or $env/dynamic/private, and server code in $lib/server.
- Never keep one user's data in a module-level variable on the server: it is shared between requests.
- Run svelte-check before calling a change done.`,
  },
  {
    id: "angular",
    title: "Angular",
    description: "Rules for modern Angular: standalone components, signals, inject(), built-in control flow, typed forms and lazy routes.",
    category: "dev",
    body: `## Angular
- Check the Angular version in package.json first; the recommended APIs changed a lot between versions.
- Write standalone components. Do not add new NgModules.
- Use signals for component state: signal, computed, input(), output(). Use effect only to sync with something outside Angular.
- Use @if, @for (with track) and @switch instead of *ngIf, *ngFor and ngSwitch.
- Inject dependencies with inject(). Keep HTTP calls and business logic in services, not components.
- Follow the project's change detection setup. If its components use ChangeDetectionStrategy.OnPush, new ones do too.
- Use RxJS for streams and events; unsubscribe with takeUntilDestroyed or the async pipe, and never nest subscribe calls.
- Use typed reactive forms, and lazy load routes with loadComponent.
- Generate with ng generate, and run ng build and ng test before calling a change done.`,
  },
  {
    id: "django",
    title: "Django",
    description: "Rules for Django: thin views, migrations, N+1 queries, object permissions, settings and safe templates.",
    category: "dev",
    body: `## Django
- Follow the project's app layout. Keep views thin; put query logic in managers and querysets, and business logic in functions you can test.
- Every model change comes with a migration (makemigrations). Never edit a migration that has already been applied elsewhere.
- Avoid N+1 queries: select_related for foreign keys, prefetch_related for many-to-many and reverse relations.
- Update counters with F() expressions and group related writes in transaction.atomic().
- Use the ORM. If raw SQL is needed, pass parameters, never string formatting.
- Validate input with forms or serializers, and check object permissions in every view, for example by filtering on the current user.
- Never mark user content as safe in templates, and do not disable CSRF protection to fix an error.
- SECRET_KEY, database URLs and DEBUG come from the environment. DEBUG is False in production.
- In a new project, set a custom user model before the first migration. Run manage.py check --deploy and the tests before a release.`,
  },
  {
    id: "spring-boot",
    title: "Spring Boot",
    description: "Rules for Spring Boot services: constructor injection, DTOs, transactions, validation, error responses and test slices.",
    category: "dev",
    body: `## Spring Boot
- Check the Spring Boot and Java versions in the build file first. Version 3 and later use jakarta.* imports where version 2 used javax.*.
- Inject through the constructor with final fields, never with @Autowired on a field.
- Keep the layers apart: controllers handle HTTP, services hold the logic, repositories read and write data.
- Return DTOs (records work well), never JPA entities.
- Validate request bodies with @Valid and Bean Validation, and turn exceptions into ProblemDetail in one @RestControllerAdvice.
- Put @Transactional on public service methods. It has no effect when a class calls its own method.
- Avoid N+1 queries with a fetch join or @EntityGraph, and keep spring.jpa.open-in-view false.
- Change the schema with Flyway or Liquibase; never use ddl-auto=update in production.
- Read settings through @ConfigurationProperties, and keep secrets out of application.yml.
- Test with the smallest slice that works (@WebMvcTest, @DataJpaTest), with Testcontainers for a real database.`,
  },
  {
    id: "laravel",
    title: "Laravel",
    description: "Rules for Laravel: Form Requests, policies, eager loading, mass assignment, queues and configuration.",
    category: "dev",
    body: `## Laravel
- Check the Laravel version in composer.json, and create files with the php artisan make: commands so they match the project.
- Keep controllers thin. Validate in Form Requests, and use only $request->validated() to write data.
- Authorize every action with policies or gates, not only in the view.
- Prevent N+1 queries with with() or load(). Turn on Model::preventLazyLoading() outside production.
- Protect models from mass assignment, and never pass $request->all() to create() or update().
- Call env() only in config files: once the config is cached, it returns null elsewhere. Use config() in code.
- Every schema change is a migration. Never edit one that has already run in production.
- Return API data through API Resources, and move slow work (mail, exports, API calls) to queued jobs.
- In Blade, print with {{ }}. Use {!! !!} only for HTML you made yourself.
- Run Pint and the tests (php artisan test) before calling a change done.`,
  },
  {
    id: "dotnet",
    title: "C# + ASP.NET Core",
    description: "Rules for C# and ASP.NET Core: nullable types, async all the way, dependency lifetimes, EF Core queries and options.",
    category: "dev",
    body: `## C# + ASP.NET Core
- Keep nullable reference types on, and fix warnings instead of hiding them with ! or #pragma.
- Use async all the way. Never block with .Result or .Wait(), and never write async void outside event handlers.
- Accept a CancellationToken in I/O methods and pass it on.
- Get dependencies through the constructor. Do not inject a scoped service such as a DbContext into a singleton.
- Create HTTP clients with IHttpClientFactory, not new HttpClient() per call.
- With EF Core, use AsNoTracking for reads, project to DTOs with Select, and change the schema through migrations.
- Use records for DTOs and return ProblemDetails for errors. Never return entities or stack traces.
- Bind settings to options classes. Keep secrets in user secrets or a vault, not in appsettings.json.
- Log with message templates: logger.LogInformation("Order {OrderId} paid", id), not string interpolation.
- Run dotnet build, dotnet test and dotnet format before calling a change done.`,
  },
  {
    id: "rust",
    title: "Rust",
    description: "Rules for Rust: handle errors without unwrap, borrow before cloning, explain unsafe, and keep clippy and rustfmt clean.",
    category: "dev",
    body: `## Rust
- Return Result and use ?. Keep unwrap() and expect() for tests and for cases that truly cannot fail, and say why in the expect message.
- Use a typed error (such as thiserror) in libraries; anyhow is fine in applications.
- Take &str and &[T] in function arguments. Do not add clone() only to quiet the borrow checker; rethink who owns the value.
- Use enums and match to make invalid states impossible. Avoid a catch-all _ arm on your own enums.
- Avoid unsafe. When it is needed, keep it small and write a // SAFETY: comment saying why it is sound.
- In async code, do not block the runtime and do not hold a std Mutex guard across an .await.
- Add a dependency with cargo add, and turn off default features you do not need.
- Run cargo fmt, cargo clippy --all-targets -- -D warnings and cargo test before calling a change done.`,
  },
  {
    id: "flutter",
    title: "Flutter",
    description: "Rules for Flutter apps: small const widgets, state management, dispose, async gaps, theming and widget tests.",
    category: "dev",
    body: `## Flutter
- Split large build methods into small widget classes, not helper methods that return widgets, and use const constructors where possible.
- Keep build free of side effects: no requests, no setState, no new controllers.
- Follow the state management the project already uses (Riverpod, Bloc, Provider). Do not add a second one.
- Dispose every controller, focus node, animation and stream subscription.
- After an await, check context.mounted before using the BuildContext.
- Use ListView.builder for long or unknown-length lists.
- Take colors and text styles from Theme.of(context), and check small screens, large text and dark mode.
- Keep null safety honest: avoid ! and late when a nullable type or an early return works.
- Keep API keys off the device. Anything in the app bundle can be read.
- Run dart format, flutter analyze and flutter test before calling a change done.`,
  },
  {
    id: "terraform",
    title: "Terraform",
    description: "Rules for Terraform: read the plan first, pinned providers, remote state, for_each over count, and no secrets in code.",
    category: "cloud",
    body: `## Terraform
- Run terraform fmt, validate and plan after every change, and show the plan. Never run apply or destroy unless the user asked for it.
- Read the plan for "must be replaced" and "will be destroyed". For a database or a disk, that can mean data loss: stop and ask.
- Pin the Terraform version and provider versions, and commit .terraform.lock.hcl.
- Keep state in a remote backend with locking. Never commit .tfstate or edit it by hand.
- Use for_each with stable keys instead of count for a set of resources; removing one item then does not shift the others.
- Rename with a moved block and adopt existing resources with an import block, instead of recreating them.
- Give every variable a type and description, and mark secrets as sensitive. They are still stored in state, so restrict who can read it.
- Use least-privilege IAM: no "*" for both action and resource, and no 0.0.0.0/0 on admin ports.
- Check arguments against the provider's documentation for the pinned version, not from memory.`,
  },
];
