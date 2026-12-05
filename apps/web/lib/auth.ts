import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { emailOTP } from "better-auth/plugins";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { dbNow, getDb } from "@/db/client";
import * as schema from "@/db/schema";
import { fmt } from "./i18n/config";
import { mailConfigured, mailT, sendMail } from "./mail";

export const githubConfigured = () => !!(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET);
export const googleConfigured = () => !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

function create() {
  // Plan §5: the first super admin is whoever signs in with a GitHub numeric id listed here (ids never change, usernames can).
  const superAdmins = (process.env.SUPER_ADMIN_GITHUB_IDS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  // Or by Google account email (see the account hook for why only Google-verified addresses count).
  const adminEmails = (process.env.SUPER_ADMIN_EMAILS ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  return betterAuth({
    database: drizzleAdapter(dbNow(), { provider: "pg", schema }),
    // Email and password works with no setup, so sign-in is never blocked on an OAuth app.
    // With mail set up (see lib/mail.ts) a new email account must enter a 6-digit code from its inbox before it can sign in,
    // and "Forgot password?" resets by code. Without mail, accounts work unchecked (an unchecked address grants nothing: see the admin hook).
    emailAndPassword: { enabled: true, minPasswordLength: 10, revokeSessionsOnPasswordReset: true, requireEmailVerification: mailConfigured() },
    emailVerification: { autoSignInAfterVerification: true },
    socialProviders: {
      // Google: callback <BETTER_AUTH_URL>/api/auth/callback/google (Google Cloud Console → OAuth client, type Web application).
      // Only providers with keys are registered, so an unset one is simply absent instead of a broken button.
      ...(googleConfigured() && { google: { clientId: process.env.GOOGLE_CLIENT_ID!, clientSecret: process.env.GOOGLE_CLIENT_SECRET! } }),
      ...(githubConfigured() && { github: {
        clientId: process.env.GITHUB_CLIENT_ID ?? "",
        clientSecret: process.env.GITHUB_CLIENT_SECRET ?? "",
        // Kept current on every sign-in, since GitHub usernames can change.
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
      account: {
        create: {
          after: async (acc) => {
            const promote = () => dbNow().update(schema.user).set({ role: "super_admin" }).where(eq(schema.user.id, acc.userId));
            if (acc.providerId === "github" && superAdmins.includes(acc.accountId)) await promote();
            if (acc.providerId === "google" && adminEmails.length) {
              const db = dbNow();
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
              sendVerificationOnSignUp: true,
              overrideDefaultEmailVerification: true,
              disableSignUp: true, // codes never create accounts; sign-up goes through the form (password + terms)
              async sendVerificationOTP({ email, otp, type }, ctx) {
                const t = mailT(ctx?.request).mail;
                const reset = type === "forget-password";
                await sendMail(email, reset ? t.resetSubject : t.verifySubject, fmt(reset ? t.resetBody : t.verifyBody, { code: otp }));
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
  await getDb(); // migrations first
  return (auth ??= create());
}

export async function getSession() {
  const a = await getAuth();
  return a.api.getSession({ headers: await headers() });
}
