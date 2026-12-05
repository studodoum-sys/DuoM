// The four UI dictionaries. Each is small; the page sends only the reader's one to the browser.
import type { Locale } from "./config";
import { en, type Dict } from "./en";
import { ja } from "./ja";
import { ko } from "./ko";
import { zh } from "./zh";

export type { Dict };
const DICTS: Record<Locale, Dict> = { en, ko, ja, zh };
export const getDict = (lang: Locale) => DICTS[lang];
