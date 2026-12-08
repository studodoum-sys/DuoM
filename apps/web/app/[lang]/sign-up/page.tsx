import { getT } from "@/lib/i18n/server";
import { AuthPage } from "../sign-in/page";

export async function generateMetadata() {
  return { title: (await getT()).signIn.create };
}

export default function SignUpPage({ searchParams }: PageProps<"/[lang]/sign-up">) {
  return <AuthPage kind="up" searchParams={searchParams} />;
}
