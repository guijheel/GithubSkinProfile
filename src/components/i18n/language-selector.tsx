"use client";

import { Check, Globe } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { LOCALES, type Locale } from "@/i18n/config";
import { useLocale } from "@/i18n/provider";
import { cn } from "@/lib/utils";

/**
 * Interface language selector. Changing the language updates the i18next
 * instance, the document `lang`/`dir` attributes, the cookie and localStorage,
 * then refreshes server components without a full page reload.
 */
export function LanguageSelector({
  variant = "compact",
  className,
}: {
  variant?: "compact" | "settings";
  className?: string;
}) {
  const { t } = useTranslation();
  const { locale, setLocale } = useLocale();

  function change(next: Locale) {
    if (next === locale) return;
    setLocale(next);
    toast.success(t("settings.languageSaved"));
  }

  if (variant === "settings") {
    return (
      <div className={cn("grid gap-2 sm:grid-cols-2", className)} role="radiogroup" aria-label={t("a11y.languageSelector")}>
        {LOCALES.map((entry) => {
          const selected = entry.code === locale;
          return (
            <button
              key={entry.code}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => change(entry.code)}
              className={cn(
                "flex items-center gap-3 rounded-xl border p-3 text-left text-sm transition",
                selected
                  ? "border-accent/50 bg-accent/10 text-foreground"
                  : "border-border bg-black/20 text-muted hover:border-[#3F3F46] hover:text-foreground",
              )}
            >
              <span aria-hidden="true" className="text-lg leading-none">
                {entry.flag}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate">{entry.nativeName}</span>
                <span className="block text-[10px] uppercase tracking-wide text-muted">
                  {entry.code}
                  {entry.dir === "rtl" ? " · RTL" : ""}
                </span>
              </span>
              {selected ? <Check className="size-4 shrink-0 text-accent" /> : null}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <label className={cn("relative inline-flex items-center", className)}>
      <Globe className="pointer-events-none absolute start-2 size-3.5 text-muted" aria-hidden="true" />
      <span className="sr-only">{t("a11y.languageSelector")}</span>
      <select
        value={locale}
        onChange={(event) => change(event.target.value as Locale)}
        aria-label={t("a11y.languageSelector")}
        className="h-9 cursor-pointer appearance-none rounded-lg border border-border bg-black/20 ps-7 pe-6 text-xs text-muted transition hover:border-[#3F3F46] hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        {LOCALES.map((entry) => (
          <option key={entry.code} value={entry.code} className="bg-[#131317] text-foreground">
            {entry.flag} {entry.nativeName}
          </option>
        ))}
      </select>
      <svg
        aria-hidden="true"
        viewBox="0 0 12 12"
        className="pointer-events-none absolute end-2 size-2.5 text-muted"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      >
        <path d="m2 4 4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </label>
  );
}
