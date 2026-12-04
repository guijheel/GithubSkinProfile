import type { Locale } from "@/i18n/config";

/**
 * Locale-aware formatting through the native Intl API: no formatting library,
 * no external service. Missing dates return `null` so callers can render the
 * translated "never" label themselves.
 */

function toDate(value: Date | string | number | null | undefined): Date | null {
  if (value === null || value === undefined || value === "") return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function createFormatters(locale: Locale) {
  return {
    date(value: Date | string | number | null | undefined, options: Intl.DateTimeFormatOptions = {}) {
      const date = toDate(value);
      if (!date) return null;
      return new Intl.DateTimeFormat(locale, { dateStyle: "medium", ...options }).format(date);
    },

    dateTime(value: Date | string | number | null | undefined) {
      const date = toDate(value);
      if (!date) return null;
      return new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(date);
    },

    number(value: number, options: Intl.NumberFormatOptions = {}) {
      return new Intl.NumberFormat(locale, options).format(value);
    },

    percent(value: number, fractionDigits = 0) {
      return new Intl.NumberFormat(locale, {
        style: "percent",
        minimumFractionDigits: fractionDigits,
        maximumFractionDigits: fractionDigits,
      }).format(value);
    },

    currency(value: number, currency: string) {
      return new Intl.NumberFormat(locale, { style: "currency", currency }).format(value);
    },

    list(items: string[]) {
      return new Intl.ListFormat(locale, { style: "long", type: "conjunction" }).format(items);
    },

    relative(value: Date | string | number | null | undefined) {
      const date = toDate(value);
      if (!date) return null;
      const seconds = Math.round((date.getTime() - Date.now()) / 1000);
      const formatter = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
      const units: Array<[Intl.RelativeTimeFormatUnit, number]> = [
        ["year", 31_536_000],
        ["month", 2_592_000],
        ["week", 604_800],
        ["day", 86_400],
        ["hour", 3_600],
        ["minute", 60],
      ];
      for (const [unit, secondsInUnit] of units) {
        const amount = Math.round(seconds / secondsInUnit);
        if (Math.abs(amount) >= 1) return formatter.format(amount, unit);
      }
      return formatter.format(0, "second");
    },
  };
}

export type Formatters = ReturnType<typeof createFormatters>;

export function isRtlLocale(locale: Locale) {
  return locale === "ar";
}
