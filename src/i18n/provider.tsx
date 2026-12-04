"use client";

import i18next, { type i18n as I18nInstance } from "i18next";
import { useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useTransition,
} from "react";
import { I18nextProvider, initReactI18next } from "react-i18next";
import {
  LOCALE_COOKIE,
  LOCALE_COOKIE_MAX_AGE,
  LOCALE_STORAGE_KEY,
  getLocaleDefinition,
  getLocaleDirection,
  isLocale,
  type Direction,
  type Locale,
} from "@/i18n/config";
import { optionsFor } from "@/i18n/create";
import { createFormatters, type Formatters } from "@/i18n/format";

type LocaleContextValue = {
  locale: Locale;
  dir: Direction;
  setLocale: (locale: Locale) => void;
};

const LocaleContext = createContext<LocaleContextValue | null>(null);

export function I18nProvider({
  initialLocale,
  children,
}: {
  initialLocale: Locale;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [instance] = useState<I18nInstance>(() => {
    const created = i18next.createInstance();
    created.use(initReactI18next);
    void created.init(optionsFor(initialLocale));
    return created;
  });
  const [locale, setLocaleState] = useState<Locale>(initialLocale);
  const [, startTransition] = useTransition();

  const apply = useCallback(
    (next: Locale, persist: boolean) => {
      if (!isLocale(next)) return;
      void instance.changeLanguage(next);
      setLocaleState(next);

      document.documentElement.lang = next;
      document.documentElement.dir = getLocaleDirection(next);

      if (persist) {
        try {
          window.localStorage.setItem(LOCALE_STORAGE_KEY, next);
        } catch {
          // Private mode can refuse storage; the cookie below is the fallback.
        }
        const secure = window.location.protocol === "https:" ? "; secure" : "";
        document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=${LOCALE_COOKIE_MAX_AGE}; samesite=lax${secure}`;
      }

      // Re-render server components with the new locale. This is a soft
      // refresh: the page does not reload and client state is preserved.
      startTransition(() => router.refresh());
    },
    [instance, router],
  );

  useEffect(() => {
    const stored = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (stored && isLocale(stored) && stored !== initialLocale) {
      apply(stored, true);
    }
  }, [apply, initialLocale]);

  const value = useMemo<LocaleContextValue>(
    () => ({
      locale,
      dir: getLocaleDirection(locale),
      setLocale: (next: Locale) => apply(next, true),
    }),
    [apply, locale],
  );

  return (
    <LocaleContext.Provider value={value}>
      <I18nextProvider i18n={instance}>{children}</I18nextProvider>
    </LocaleContext.Provider>
  );
}

export function useLocale() {
  const context = useContext(LocaleContext);
  if (!context) {
    throw new Error("useLocale must be used inside <I18nProvider>");
  }
  return context;
}

export function useFormatters(): Formatters {
  const { locale } = useLocale();
  return useMemo(() => createFormatters(locale), [locale]);
}

export function useLocaleName() {
  const { locale } = useLocale();
  return getLocaleDefinition(locale).nativeName;
}
