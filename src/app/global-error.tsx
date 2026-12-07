"use client";

import { useEffect, useState } from "react";
import { I18nextProvider, useTranslation } from "react-i18next";
import { createI18nInstance } from "@/i18n/create";
import { DEFAULT_LOCALE } from "@/i18n/config";

/**
 * Replaces the root layout when rendering itself fails, so it cannot rely on
 * the app shell, the locale cookie or the Tailwind bundle. It renders one of
 * the nine catalogues (English, the default) with the few inline styles the
 * catastrophic case needs.
 */
function GlobalErrorContent({
  digest,
  reset,
}: {
  digest?: string;
  reset: () => void;
}) {
  const { t } = useTranslation();

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        padding: "24px",
        background: "#09090B",
        color: "#FAFAFA",
        fontFamily: "system-ui, -apple-system, Segoe UI, sans-serif",
        textAlign: "center",
      }}
    >
      <div style={{ maxWidth: "26rem" }}>
        <h1 style={{ fontSize: "1.35rem", margin: 0 }}>{t("error.title")}</h1>
        <p style={{ color: "#A1A1AA", fontSize: "0.9rem", marginTop: "0.6rem" }}>
          {t("error.description")}
        </p>
        {digest ? (
          <p style={{ color: "#7A7A85", fontSize: "0.7rem", marginTop: "0.75rem" }}>{digest}</p>
        ) : null}
        <button
          type="button"
          onClick={reset}
          style={{
            marginTop: "1.5rem",
            padding: "0.55rem 1rem",
            borderRadius: "0.5rem",
            border: "none",
            background: "#6D4AEB",
            color: "#fff",
            fontSize: "0.85rem",
            cursor: "pointer",
          }}
        >
          {t("error.retry")}
        </button>
      </div>
    </div>
  );
}

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  // No provider is mounted at this level: create a private instance so the
  // strings still come from the translation catalogues.
  const [instance] = useState(() => createI18nInstance(DEFAULT_LOCALE));

  useEffect(() => {
    console.error("[global-error]", error.digest ?? "no-digest");
  }, [error.digest]);

  return (
    <html lang={DEFAULT_LOCALE}>
      <body>
        <I18nextProvider i18n={instance}>
          <GlobalErrorContent digest={error.digest} reset={reset} />
        </I18nextProvider>
      </body>
    </html>
  );
}
