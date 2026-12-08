import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { emailOTP } from "better-auth/plugins";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { accountsDbNow, getAccountsDb } from "@/db/client";
import * as schema from "@/db/schema";
import { fmt } from "./i18n/config";
import { codeMailHtml, mailConfigured, mailT, sendMail } from "./mail";

export const githubConfigured = () => !!(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET);
export const googleConfigured = () => !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

function create() {
  // Plan §5: the first super admin is whoever signs in with a GitHub numeric id listed here (ids never change, usernames can).
  const superAdmins = (process.env.SUPER_ADMIN_GITHUB_IDS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  // Or by Google account email (see the account hook for why only Google-verified addresses count).
  const adminEmails = (process.env.SUPER_ADMIN_EMAILS ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  return betterAuth({
    database: drizzleAdapter(accountsDbNow(), { provider: "pg", schema }),
    // Email and password works with no setup, so sign-in is never blocked on an OAuth app.
    // Sign-up signs in at once. With mail set up (see lib/mail.ts) the address is checked by a 6-digit code only where it
    // matters: before the first API key (keys page + createKeyAction), and "Forgot password?" resets by code.
    // An unchecked address grants nothing else (see the admin hook).
    emailAndPassword: { enabled: true, minPasswordLength: 10, revokeSessionsOnPasswordReset: true },
    emailVerification: { autoSignInAfterVerification: true },
    socialProviders: {
      // Google: callback <BETTER_AUTH_URL>/api/auth/callback/google (Google Cloud Console → OAuth client, type Web application).
      // Only providers with keys are registered, so an unset one is simply absent instead of a broken button.
      // Profile picture kept current on every sign-in (the user hook below keeps the name and email set on DuoM).
      ...(googleConfigured() && { google: { clientId: process.env.GOOGLE_CLIENT_ID!, clientSecret: process.env.GOOGLE_CLIENT_SECRET!, overrideUserInfoOnSignIn: true } }),
      ...(githubConfigured() && { github: {
        clientId: process.env.GITHUB_CLIENT_ID ?? "",
        clientSecret: process.env.GITHUB_CLIENT_SECRET ?? "",
        // Login and picture kept current on every sign-in, since GitHub usernames and avatars can change.
        overrideUserInfoOnSignIn: true,
        mapProfileToUser: (profile) => ({ githubLogin: profile.login }),
      } }),
    },
    session: { expiresIn: 30 * 24 * 3600 },
    user: {
      // Self-serve from Settings. Needs the password, or for Google/GitHub-only users a sign-in within the last day.
      deleteUser: { enabled: true },
      additionalFields: {
        role: { type: "string", defaultValue: "user", input: false },
        githubLogin: { type: "string", required: false, input: false },
      },
    },
    databaseHooks: {
      user: {
        update: {
          // Sign-in with Google/GitHub refreshes the picture (and GitHub login) only: a name changed in Settings, and the
          // sign-in email, stay as they are.
          before: async (data, ctx) => {
            if (!ctx?.path?.startsWith("/callback")) return;
            const { name: _name, email: _email, ...rest } = data;
            return { data: rest };
          },
        },
      },
      account: {
        create: {
          after: async (acc) => {
            const promote = () => accountsDbNow().update(schema.user).set({ role: "super_admin" }).where(eq(schema.user.id, acc.userId));
            if (acc.providerId === "github" && superAdmins.includes(acc.accountId)) await promote();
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
      ...(mailConfigured()
        ? [
            emailOTP({
              otpLength: 6,
              expiresIn: 10 * 60,
              allowedAttempts: 5,
              overrideDefaultEmailVerification: true,
              disableSignUp: true, // codes never create accounts; sign-up goes through the form (password + terms)
              async sendVerificationOTP({ email, otp, type }, ctx) {
                const d = mailT(ctx?.request);
                const t = d.mail;
                const reset = type === "forget-password";
                // The code leads the subject, so it shows in the inbox and notification without opening the mail.
                await sendMail(
                  email,
                  `${otp} · ${reset ? t.resetSubject : t.verifySubject}`,
                  fmt(reset ? t.resetBody : t.verifyBody, { code: otp }),
                  codeMailHtml({ lead: reset ? t.resetLead : t.verifyLead, code: otp, expires: t.expires, ignore: reset ? t.ignoreReset : t.ignore, contact: d.footer.contact }),
                );
              },
            }),
          ]
        : []),
      nextCookies(),
    ],
  });
}

let auth: ReturnType<typeof create> | undefined;
// Created on first use: building the app must not open the database.
export async function getAuth() {
  await getAccountsDb(); // migrations first (local)
  return (auth ??= create());
}

export async function getSession() {
  const a = await getAuth();
  return a.api.getSession({ headers: await headers() });
}
