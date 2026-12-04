"use client";

import { useEffect } from "react";
import { LOCALE_COOKIE, LOCALE_STORAGE_KEY, getLocaleDirection, isLocale } from "@/i18n/config";

function readCookie(name: string) {
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match?.[1] ? decodeURIComponent(match[1]) : null;
}

/**
 * Public pages are rendered statically in English. This component applies the
 * visitor's stored interface language to the document (`lang` / `dir`) without
 * turning every route dynamic. Search engines therefore index one canonical
 * English document instead of duplicated per-language pages.
 */
export function LocaleAttributes() {
  useEffect(() => {
    let stored: string | null = null;
    try {
      stored = window.localStorage.getItem(LOCALE_STORAGE_KEY) ?? readCookie(LOCALE_COOKIE);
    } catch {
      stored = readCookie(LOCALE_COOKIE);
    }
    if (!stored || !isLocale(stored)) return;
    document.documentElement.lang = stored;
    document.documentElement.dir = getLocaleDirection(stored);
  }, []);

  return null;
}
