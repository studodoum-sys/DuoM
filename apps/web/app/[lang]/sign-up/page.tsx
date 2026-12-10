import { getT } from "@/lib/i18n/server";
import { AuthPage } from "../sign-in/page";

export async function generateMetadata() {
  // A form, not content: item pages link here with ?next= / ?item=, so each would show up as a duplicate.
  return { title: (await getT()).signIn.create, robots: { index: false } };
}

export default function SignUpPage({ searchParams }: PageProps<"/[lang]/sign-up">) {
  return <AuthPage kind="up" searchParams={searchParams} />;
}
