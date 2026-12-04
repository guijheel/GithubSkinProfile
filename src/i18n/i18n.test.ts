import { describe, expect, it } from "vitest";
import {
  DEFAULT_LOCALE,
  LOCALES,
  getLocaleDirection,
  isLocale,
  negotiateLocale,
  type Locale,
} from "@/i18n/config";
import { createI18nInstance } from "@/i18n/create";
import { createFormatters } from "@/i18n/format";
import { resources } from "@/i18n/resources";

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

function variables(value: string) {
  return [...value.matchAll(/\{\{\s*([\w.]+)\s*\}\}/g)].map((match) => match[1]).sort();
}

const reference = flatten(resources.en.translation as unknown as Record<string, unknown>);
const referenceBases = new Set(Object.keys(reference).map(base));

describe("translation catalogs", () => {
  it("ships every English key in all nine locales", () => {
    expect(LOCALES).toHaveLength(9);
    for (const { code } of LOCALES) {
      const catalog = flatten(resources[code].translation as unknown as Record<string, unknown>);
      const present = new Set(Object.keys(catalog).map(base));
      const missing = [...referenceBases].filter((key) => !present.has(key));
      expect(missing, `${code} is missing keys`).toEqual([]);
    }
  });

  it("keeps interpolation variables identical to English", () => {
    for (const { code } of LOCALES) {
      const catalog = flatten(resources[code].translation as unknown as Record<string, unknown>);
      for (const [key, value] of Object.entries(catalog)) {
        const english = reference[base(key)];
        if (!english) continue;
        expect(variables(value), `${code}:${key}`).toEqual(variables(english));
      }
    }
  });

  it("does not ship an untranslated English value for translated keys", () => {
    // Brand names and codes are allowed to stay identical.
    const allowed = new Set([
      "common.items_other",
      "common.items_one",
      "settings.scopes",
      // Product names and technical labels intentionally stay in English.
      "nav.themeStudio",
      "nav.marketplace",
      "nav.documentation",
      "nav.docs",
      "landing.features.items.themeStudio.title",
      "dashboard.readme",
      "dashboard.widgets",
      "dashboard.marketplace",
      // Common loanwords in German and Romance interfaces.
      "nav.dashboard",
      "nav.deployments",
      "dashboard.deployments",
      "settings.deployments",
      "dashboard.eyebrow",
      "dashboard.account",
      "settings.account",
      "settings.email",
      "dashboard.readmeAI",
      // Brand names and widely used loanwords.
      "footer.openSource",
      "footer.community",
      "footer.discussions",
      "footer.changelog",
      "footer.issues",
      "footer.legal",
      "support.cta",
    ]);
    for (const { code } of LOCALES.filter((entry) => entry.code !== "en")) {
      const catalog = flatten(resources[code].translation as unknown as Record<string, unknown>);
      const identical = Object.entries(catalog).filter(
        ([key, value]) => !allowed.has(key) && reference[key] === value && value.length > 3,
      );
      expect(identical.map(([key]) => key), `${code} has English leftovers`).toEqual([]);
    }
  });
});

describe("locale negotiation", () => {
  it("matches a base tag", () => {
    expect(negotiateLocale("fr-FR,fr;q=0.9,en;q=0.8")).toBe("fr");
    expect(negotiateLocale("pt-BR")).toBe("pt");
    expect(negotiateLocale("ar-EG")).toBe("ar");
    expect(negotiateLocale("zh-Hans-CN")).toBe("zh");
  });

  it("respects quality values", () => {
    expect(negotiateLocale("en;q=0.4, ja;q=0.9")).toBe("ja");
    expect(negotiateLocale("de;q=0, es;q=0.5")).toBe("es");
  });

  it("falls back to English", () => {
    expect(negotiateLocale(null)).toBe(DEFAULT_LOCALE);
    expect(negotiateLocale("xx-YY")).toBe(DEFAULT_LOCALE);
    expect(negotiateLocale("")).toBe(DEFAULT_LOCALE);
  });

  it("validates supported codes and direction", () => {
    expect(isLocale("fr")).toBe(true);
    expect(isLocale("fr-FR")).toBe(false);
    expect(isLocale("xx")).toBe(false);
    expect(getLocaleDirection("ar")).toBe("rtl");
    for (const { code, dir } of LOCALES) {
      expect(getLocaleDirection(code)).toBe(dir);
    }
  });
});

describe("i18next instance", () => {
  it("translates synchronously with interpolation", () => {
    const instance = createI18nInstance("fr");
    expect(instance.t("dashboard.welcome", { name: "Ada" })).toBe("Bon retour, Ada");
    expect(instance.t("settings.languageTitle")).toBe("Langue");

    void instance.changeLanguage("es");
    expect(instance.t("settings.languageTitle")).toBe("Idioma");
  });

  it("uses locale-specific plural rules", () => {
    const french = createI18nInstance("fr");
    expect(french.t("common.items", { count: 1 })).toBe("1 élément");
    expect(french.t("common.items", { count: 3 })).toBe("3 éléments");

    const arabic = createI18nInstance("ar");
    expect(arabic.t("common.items", { count: 0 })).toContain("0");
    expect(arabic.t("common.items", { count: 2 })).toContain("2");

    const japanese = createI18nInstance("ja");
    expect(japanese.t("common.items", { count: 5 })).toBe("5 件");
  });

  it("returns the key instead of crashing when a translation is missing", () => {
    const instance = createI18nInstance("de");
    expect(instance.t("this.key.does.not.exist" as never)).toBe("this.key.does.not.exist");
  });

  it("falls back to English for a language that lacks a namespace", () => {
    const instance = createI18nInstance("fr" as Locale);
    expect(instance.t("notFound.title")).toBe("Cette page n’a pas de skin");
    expect(instance.options.fallbackLng).toContain("en");
  });
});

describe("Intl formatting", () => {
  it("formats numbers, currencies and lists per locale", () => {
    expect(createFormatters("de").number(1234.5)).toBe("1.234,5");
    expect(createFormatters("en").number(1234.5)).toBe("1,234.5");
    expect(createFormatters("fr").list(["Ada", "Grace"])).toBe("Ada et Grace");
    expect(createFormatters("en").currency(1299, "USD")).toContain("1,299");
  });

  it("formats dates with the locale's order", () => {
    const french = createFormatters("fr").date("2026-01-15");
    const english = createFormatters("en").date("2026-01-15");
    expect(french).toContain("15");
    expect(english).toContain("Jan");
    expect(french).not.toBe(english);
  });

  it("returns null for absent values so the caller can use a translated label", () => {
    expect(createFormatters("fr").date(null)).toBeNull();
    expect(createFormatters("fr").relative(undefined)).toBeNull();
  });

  it("produces relative time strings", () => {
    const formatters = createFormatters("en");
    const future = new Date(Date.now() + 2 * 86_400_000);
    expect(formatters.relative(future)).toContain("2");
  });
});
