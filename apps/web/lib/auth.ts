import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { captcha, emailOTP } from "better-auth/plugins";
import { and, eq, isNull, or, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { accountsDbNow, getAccountsDb, getDb } from "@/db/client";
import * as schema from "@/db/schema";
import { tooManyCodes } from "./code-mail-limit.ts";
import { emailProblem } from "./email-check.ts";
import { dropUploads } from "./file-store";
import { fmt } from "./i18n/config";
import { getDict } from "./i18n";
import { codeMailHtml, knownMail, mailConfigured, mailLang, sendMail } from "./mail";
import { makerPrefix } from "./maker";
import { dropPicture, keepPicture } from "./picture";
import { keepSettings } from "./picture-rules";
import { dropUnfinished } from "./unfinished.ts";

export const githubConfigured = () => !!(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET);
export const googleConfigured = () => !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

function create() {
  // Plan §5: the first super admin is whoever signs in with a GitHub numeric id listed here (ids never change, usernames can).
  const superAdmins = (process.env.SUPER_ADMIN_GITHUB_IDS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  // Or by Google account email (see the account hook for why only Google-verified addresses count).
  const adminEmails = (process.env.SUPER_ADMIN_EMAILS ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  // Without mail set up nobody confirms an address, so there an unconfirmed account is not an unfinished one.
  const startOver = async (email: unknown) => void (mailConfigured() && typeof email === "string" && (await dropUnfinished(accountsDbNow(), email)));
  return betterAuth({
    database: drizzleAdapter(accountsDbNow(), { provider: "pg", schema }),
    // Email and password works with no setup, so sign-in is never blocked on an OAuth app.
    // With mail set up, an email account must confirm its address with the 6-digit code before it can sign in (sign-up,
    // step 3), so nobody signs up with someone else's address. Cloudflare Turnstile (below) checks it's a person first.
    emailAndPassword: { enabled: true, minPasswordLength: 10, maxPasswordLength: 128, revokeSessionsOnPasswordReset: true, requireEmailVerification: mailConfigured() },
    // The form asks for the code itself (app/auth-buttons.tsx). Left on, sign-up mailed one of its own just before, and the second
    // code made the first one wrong.
    emailVerification: { autoSignInAfterVerification: true, sendOnSignUp: false },
    socialProviders: {
      // Google: callback <BETTER_AUTH_URL>/api/auth/callback/google (Google Cloud Console → OAuth client, type Web application).
      // Only providers with keys are registered, so an unset one is simply absent instead of a broken button.
      // Profile picture kept current on every sign-in, unless one was set on DuoM (the user hook below keeps the name and email).
      // mapProfileToUser is the one place that knows the address before its account is looked up.
      ...(googleConfigured() && { google: { clientId: process.env.GOOGLE_CLIENT_ID!, clientSecret: process.env.GOOGLE_CLIENT_SECRET!, overrideUserInfoOnSignIn: true, mapProfileToUser: async (p) => (await startOver(p.email), keepPicture("google", p.sub, p.email)) } }),
      ...(githubConfigured() && { github: {
        clientId: process.env.GITHUB_CLIENT_ID ?? "",
        clientSecret: process.env.GITHUB_CLIENT_SECRET ?? "",
        // Picture kept current on every sign-in. The login is not taken from here: better-auth drops profile values for
        // input: false fields, and githubLogin must stay one users cannot set. The session hook below looks it up.
        overrideUserInfoOnSignIn: true,
        mapProfileToUser: async (p) => (await startOver(p.email), keepPicture("github", String(p.id), p.email)),
      } }),
    },
    session: { expiresIn: 30 * 24 * 3600 },
    // Connecting GitHub from the submit page: people often use another email there. Only someone already signed in can do it.
    account: { accountLinking: { allowDifferentEmails: true } },
    user: {
      // Self-serve from Settings. Needs the password, or for Google/GitHub-only users a sign-in within the last day.
      // Deleting the account takes its maker marks and answers off the servers (lib/maker.ts).
      deleteUser: { enabled: true, afterDelete: async (u) => {
        await dropPicture(u.image);
        await setMaker((u as { githubLogin?: string | null }).githubLogin, false).catch((e) => console.error("maker unmark failed", e));
      } },
      additionalFields: {
        role: { type: "string", defaultValue: "user", input: false },
        githubLogin: { type: "string", required: false, input: false },
        marketingOptIn: { type: "boolean", required: false, defaultValue: false, input: true },
        onboardedAt: { type: "date", required: false, input: false },
      },
    },
    // No account, and no code mailed, for an address that can't receive mail (a made-up Gmail ID, a domain with no
    // mail server): each code sent to nowhere costs sending quota and the sender's reputation.
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        // The address was put there by app/api/auth/[...all]/route.ts.
        if (tooManyCodes(ctx.path, ctx.body?.email, ctx.headers?.get("x-forwarded-for") ?? "local")) throw new APIError("TOO_MANY_REQUESTS", { message: "Too many codes. Please try again in an hour." });
        if (ctx.path !== "/sign-up/email" && ctx.path !== "/email-otp/send-verification-otp") return;
        const problem = await emailProblem(String(ctx.body?.email ?? ""));
        if (problem) throw new APIError("BAD_REQUEST", { code: `EMAIL_${problem.toUpperCase()}`, message: "This email address can't receive mail." });
        if (ctx.path === "/sign-up/email") await startOver(ctx.body?.email);
      }),
    },
    databaseHooks: {
      // Signing in with a linked GitHub account stores its current login and marks its io.github.<login>/ servers maker verified. A GitHub or
      // database hiccup must not block sign-in: the next sign-in tries again.
      session: {
        create: {
          after: async (sess) => {
            const mark = async () => {
              const [gh] = await accountsDbNow().select({ id: schema.account.accountId }).from(schema.account).where(and(eq(schema.account.userId, sess.userId), eq(schema.account.providerId, "github")));
              if (gh) await markMaker(sess.userId, gh.id);
            };
            await mark().catch((e) => console.error("maker mark failed", e));
          },
        },
      },
      user: {
        update: {
          // Sign-in with Google/GitHub refreshes the picture only: a name changed in Settings, and the
          // sign-in email, stay as they are.
          before: async (data, ctx) => ({ data: keepSettings(ctx?.path, data) }),
        },
      },
      account: {
        // GitHub connected again to an account that already had it: better-auth updates the row instead of creating one,
        // so the login is stored here too (else /submit keeps asking to connect).
        update: {
          after: async (acc) => {
            if (acc.providerId === "github") await markMaker(acc.userId, acc.accountId).catch((e) => console.error("maker mark failed", e));
          },
        },
        create: {
          after: async (acc) => {
            const promote = () => accountsDbNow().update(schema.user).set({ role: "super_admin" }).where(eq(schema.user.id, acc.userId));
            if (acc.providerId === "github" && superAdmins.includes(acc.accountId)) await promote();
            // GitHub connected to an account that is already signed in (app/[lang]/submit): no new session, so mark it here.
            if (acc.providerId === "github") await markMaker(acc.userId, acc.accountId).catch((e) => console.error("maker mark failed", e));
            if (acc.providerId === "google" && adminEmails.length) {
              const db = accountsDbNow();
              const [u] = await db.select().from(schema.user).where(eq(schema.user.id, acc.userId));
              const accounts = await db.select({ p: schema.account.providerId }).from(schema.account).where(eq(schema.account.userId, acc.userId));
              // Only an address Google itself verified, on a user nobody made with a password first: email sign-up is
              // unverified, so a squatter could register the admin's address and later get Google linked to it.
              if (u?.emailVerified && adminEmails.includes(u.email.toLowerCase()) && !accounts.some((a) => a.p === "credential")) await promote();
            }
          },
        },
      },
    },
    plugins: [
      // "Verifying you are human" on the sign-up form, when TURNSTILE_SECRET_KEY (and NEXT_PUBLIC_TURNSTILE_SITE_KEY) are set.
      ...(process.env.TURNSTILE_SECRET_KEY ? [captcha({ provider: "cloudflare-turnstile", secretKey: process.env.TURNSTILE_SECRET_KEY, endpoints: ["/sign-up/email"] })] : []),
      ...(mailConfigured()
        ? [
            emailOTP({
              otpLength: 6,
              expiresIn: 10 * 60,
              allowedAttempts: 5,
              storeOTP: "hashed", // a copy of the database must not hold codes that work
              overrideDefaultEmailVerification: true,
              disableSignUp: true, // codes never create accounts; sign-up goes through the form (password + terms)
              async sendVerificationOTP({ email, otp, type }, ctx) {
                const lang = mailLang(ctx?.request);
                const d = getDict(lang);
                const t = d.mail;
                // Only "Forgot password?" may change the password of an account in use. When the sign-up form asks for a code for one, its
                // owner gets a mail that says so, without the code. For a new address the form's code is a reset code too (app/auth-buttons.tsx).
                const form = ctx?.path === "/email-otp/send-verification-otp";
                if (form && (await ctx.context.internalAdapter.findUserByEmail(email))?.user.emailVerified) {
                  const m = knownMail(d, lang);
                  return sendMail(email, m.subject, m.text, m.html);
                }
                const reset = type === "forget-password" && !form;
                // The code is in the subject, as Vercel does, so it shows in the inbox and notification without opening the mail.
                await sendMail(
                  email,
                  `${reset ? t.resetSubject : t.verifySubject}: ${otp}`,
                  fmt(reset ? t.resetBody : t.verifyBody, { code: otp }),
                  codeMailHtml({ title: reset ? t.resetTitle : t.verifyTitle, lead: reset ? t.resetLead : t.verifyLead, code: otp, expires: t.expires, ignore: reset ? t.ignoreReset : t.ignore, contact: d.footer.contact }),
                );
              },
            }),
          ]
        : []),
      nextCookies(),
    ],
  });
}

// The current login of a GitHub account, by its numeric id (ids never change; logins can).
async function githubLoginOf(id: string) {
  if (!/^\d{1,12}$/.test(id)) return null;
  const token = process.env.GITHUB_TOKEN;
  const res = await fetch(`https://api.github.com/user/${id}`, {
    headers: { "user-agent": "duom", accept: "application/vnd.github+json", ...(token && { authorization: `Bearer ${token}` }) },
    signal: AbortSignal.timeout(5000),
  });
  const login = res.ok ? ((await res.json()) as { login?: unknown }).login : null;
  return typeof login === "string" ? login : null;
}

// Stores the GitHub account's current login on the DuoM account and marks its servers.
async function markMaker(userId: string, githubId: string) {
  const login = await githubLoginOf(githubId);
  if (!login) return;
  await accountsDbNow().update(schema.user).set({ githubLogin: login }).where(eq(schema.user.id, userId));
  await setMaker(login, true);
}

// Sign-in marks every io.github.<login>/ server of that GitHub account maker verified; deleting the account takes the
// mark and the answers away, and the servers it added here itself (lib/submit.ts).
async function setMaker(login: string | null | undefined, on: boolean) {
  const prefix = makerPrefix(login);
  if (!prefix) return;
  const db = await getDb();
  const mine = sql`lower(${schema.items.name}) like ${prefix + "%"}`;
  if (on) await db.update(schema.items).set({ makerVerifiedAt: new Date() }).where(and(mine, isNull(schema.items.makerVerifiedAt)));
  else {
    const gone = await db
      .delete(schema.items)
      .where(and(mine, eq(schema.items.source, "user"), or(isNull(schema.items.hiddenAt), eq(schema.items.status, "pending"))))
      .returning({ icon: schema.items.icon, iconSource: schema.items.iconSource });
    await db.update(schema.items).set({ makerVerifiedAt: null, makerNote: null }).where(mine);
    await dropUploads(gone);
  }
}

let auth: ReturnType<typeof create> | undefined;
// Created on first use: building the app must not open the database.
export async function getAuth() {
  await getAccountsDb(); // migrations first (local)
  return (auth ??= create());
}

export async function getSession() {
  const h = await headers(); // first: a build stops here, before the database opens
  return (await getAuth()).api.getSession({ headers: h });
}
