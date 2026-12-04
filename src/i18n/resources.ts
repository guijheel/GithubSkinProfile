import ar from "@/i18n/locales/ar.json";
import de from "@/i18n/locales/de.json";
import en from "@/i18n/locales/en.json";
import es from "@/i18n/locales/es.json";
import fr from "@/i18n/locales/fr.json";
import it from "@/i18n/locales/it.json";
import ja from "@/i18n/locales/ja.json";
import pt from "@/i18n/locales/pt.json";
import zh from "@/i18n/locales/zh.json";

/**
 * English is the reference namespace: every other locale must expose the same
 * keys, which `npm run i18n:check` verifies. Missing keys fall back to English.
 */
export const resources = {
  en: { translation: en },
  fr: { translation: fr },
  es: { translation: es },
  de: { translation: de },
  it: { translation: it },
  pt: { translation: pt },
  ja: { translation: ja },
  zh: { translation: zh },
  ar: { translation: ar },
} as const;

export type Resources = typeof en;
