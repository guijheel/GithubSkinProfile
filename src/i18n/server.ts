import { cookies, headers } from "next/headers";
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE,
  getLocaleDirection,
  isLocale,
  negotiateLocale,
  type Direction,
  type Locale,
} from "@/i18n/config";
import { createI18nInstance } from "@/i18n/create";

/**
 * Locale resolution order: explicit cookie, then the browser's
 * `Accept-Language`, then English. The cookie is written by the selector and
 * read on the next server render, so server components and client components
 * always start from the same language.
 */
export async function resolveLocale(): Promise<Locale> {
  const store = await cookies();
  const fromCookie = store.get(LOCALE_COOKIE)?.value;
  if (isLocale(fromCookie)) return fromCookie;

  const acceptLanguage = (await headers()).get("accept-language");
  return negotiateLocale(acceptLanguage) ?? DEFAULT_LOCALE;
}

export async function getServerI18n() {
  const locale = await resolveLocale();
  const instance = createI18nInstance(locale);
  return {
    locale,
    dir: getLocaleDirection(locale),
    t: instance.getFixedT(locale, "translation"),
    instance,
  };
}
