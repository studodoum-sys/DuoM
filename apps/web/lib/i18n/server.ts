// Language on the server. Pages and server components read the [lang] route segment; server actions can't, so they
// read the header the proxy adds to every request.
import { headers } from "next/headers";
import { lang as rootLang } from "next/root-params";
import { DEFAULT_LOCALE, hasLocale, LANG_HEADER, type Locale } from "./config";
import { getDict } from "./index";

export async function getLang(): Promise<Locale> {
  const l = await rootLang();
  return hasLocale(l) ? l : DEFAULT_LOCALE;
}
export const getT = async () => getDict(await getLang());

export async function actionLang(): Promise<Locale> {
  const l = (await headers()).get(LANG_HEADER);
  return hasLocale(l) ? l : DEFAULT_LOCALE;
}
export const actionT = async () => getDict(await actionLang());
