import i18next, { type i18n as I18nInstance, type InitOptions } from "i18next";
import { DEFAULT_LOCALE, LOCALE_CODES, type Locale } from "@/i18n/config";
import { resources } from "@/i18n/resources";

export function optionsFor(locale: Locale): InitOptions {
  return {
    resources,
    lng: locale,
    fallbackLng: DEFAULT_LOCALE,
    supportedLngs: [...LOCALE_CODES],
    nonExplicitSupportedLngs: true,
    initAsync: false,
    interpolation: { escapeValue: false },
    react: { useSuspense: false },
  };
}

/**
 * Synchronous instance creation: translation JSON is bundled, so `init()`
 * resolves immediately with `initImmediate: false`.
 */
export function createI18nInstance(locale: Locale): I18nInstance {
  const instance = i18next.createInstance();
  void instance.init(optionsFor(locale));
  return instance;
}
