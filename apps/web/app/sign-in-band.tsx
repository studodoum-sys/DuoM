import { SignInLink } from "@/app/auth-buttons";
import { getSession } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";

// Under the lists, the server pages and /check, for people who are not signed in: what an account adds. Only things that work today.
// next: where to go back to after signing in.
export async function SignInBand({ next }: { next: string }) {
  const [session, t] = await Promise.all([getSession(), getT()]);
  if (session) return null;
  const c = t.signInBand;
  return (
    <section className="border-t border-line pb-10 pt-16 text-center sm:pb-16 sm:pt-24">
      <h2 className="text-balance text-[30px] font-semibold leading-[1.15] tracking-[-0.04em] sm:text-[44px]">{c.title}</h2>
      <p className="mt-3 text-balance text-[15px] leading-relaxed text-muted sm:mt-4 sm:text-[17px]">{c.sub}</p>
      <ul className="mx-auto mt-10 grid max-w-4xl gap-6 sm:mt-12 sm:grid-cols-3 sm:gap-8">
        {c.items.map(([name, text]) => (
          <li key={name}>
            <h3 className="text-balance text-[16px] font-medium">{name}</h3>
            <p className="mt-1 text-balance text-[14px] leading-relaxed text-muted">{text}</p>
          </li>
        ))}
      </ul>
      <SignInLink next={next} label={t.nav.signIn} className="press btn btn-lg btn-pill btn-main mt-10 sm:mt-12" />
    </section>
  );
}
