import { LOCALES, type Locale } from "@/i18n/config";
import { resources } from "@/i18n/resources";

/**
 * Key coverage per locale, computed from the bundled catalogs. Plural forms
 * are collapsed to their base key so `_one`/`_other`/Arabic categories are not
 * counted as separate translations.
 */

const PLURAL_SUFFIX = /_(zero|one|two|few|many|other)$/;
const base = (key: string) => key.replace(PLURAL_SUFFIX, "");

function flatten(value: Record<string, unknown>, prefix = "", target: Record<string, string> = {}) {
  for (const [key, entry] of Object.entries(value)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (entry && typeof entry === "object" && !Array.isArray(entry)) {
      flatten(entry as Record<string, unknown>, fullKey, target);
    } else {
      target[fullKey] = String(entry);
    }
  }
  return target;
}

const reference = new Set(
  Object.keys(flatten(resources.en.translation as unknown as Record<string, unknown>)).map(base),
);

export type LocaleCoverage = {
  code: Locale;
  nativeName: string;
  coverage: number;
  missing: string[];
};

export function translationCoverage(): LocaleCoverage[] {
  return LOCALES.map(({ code, nativeName }) => {
    const catalog = flatten(resources[code].translation as unknown as Record<string, unknown>);
    const present = new Set(Object.keys(catalog).map(base));
    const missing = [...reference].filter((key) => !present.has(key));
    return {
      code,
      nativeName,
      missing,
      coverage: reference.size === 0 ? 100 : Math.round(((reference.size - missing.length) / reference.size) * 100),
    };
  });
}
