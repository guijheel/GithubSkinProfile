export type Direction = "ltr" | "rtl";

export type LocaleDefinition = {
  code: string;
  nativeName: string;
  englishName: string;
  flag: string;
  dir: Direction;
};

/**
 * Supported interface languages. Adding a language means adding an entry here
 * and a JSON file in `src/i18n/locales`; the checker enforces key parity.
 */
export const LOCALES = [
  { code: "en", nativeName: "English", englishName: "English", flag: "🇬🇧", dir: "ltr" },
  { code: "fr", nativeName: "Français", englishName: "French", flag: "🇫🇷", dir: "ltr" },
  { code: "es", nativeName: "Español", englishName: "Spanish", flag: "🇪🇸", dir: "ltr" },
  { code: "de", nativeName: "Deutsch", englishName: "German", flag: "🇩🇪", dir: "ltr" },
  { code: "it", nativeName: "Italiano", englishName: "Italian", flag: "🇮🇹", dir: "ltr" },
  { code: "pt", nativeName: "Português", englishName: "Portuguese", flag: "🇵🇹", dir: "ltr" },
  { code: "ja", nativeName: "日本語", englishName: "Japanese", flag: "🇯🇵", dir: "ltr" },
  { code: "zh", nativeName: "中文", englishName: "Chinese", flag: "🇨🇳", dir: "ltr" },
  { code: "ar", nativeName: "العربية", englishName: "Arabic", flag: "🇸🇦", dir: "rtl" },
] as const satisfies readonly LocaleDefinition[];

export type Locale = (typeof LOCALES)[number]["code"];

export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE = "gss_locale";
export const LOCALE_STORAGE_KEY = "gss.locale";
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export const LOCALE_CODES = LOCALES.map((entry) => entry.code) as readonly Locale[];

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALE_CODES as readonly string[]).includes(value);
}

export function getLocaleDefinition(code: string): LocaleDefinition {
  return (
    LOCALES.find((entry) => entry.code === code) ??
    LOCALES.find((entry) => entry.code === DEFAULT_LOCALE)!
  );
}

export function getLocaleDirection(code: string): Direction {
  return getLocaleDefinition(code).dir;
}

/**
 * Picks the best supported locale from an `Accept-Language` header.
 * Base tags are matched (`pt-BR` → `pt`), quality values are respected and
 * unknown languages fall back to English.
 */
export function negotiateLocale(header: string | null | undefined): Locale {
  if (!header) return DEFAULT_LOCALE;

  const ranked = header
    .split(",")
    .map((part) => {
      const [tag, ...parameters] = part.trim().split(";");
      const quality = parameters
        .map((parameter) => parameter.trim())
        .find((parameter) => parameter.startsWith("q="));
      const weight = quality ? Number.parseFloat(quality.slice(2)) : 1;
      return { tag: (tag ?? "").trim().toLowerCase(), weight: Number.isFinite(weight) ? weight : 0 };
    })
    .filter((entry) => entry.tag.length > 0 && entry.weight > 0)
    .sort((left, right) => right.weight - left.weight);

  for (const entry of ranked) {
    if (isLocale(entry.tag)) return entry.tag;
    const base = entry.tag.split("-")[0];
    if (base && isLocale(base)) return base;
  }

  return DEFAULT_LOCALE;
}
