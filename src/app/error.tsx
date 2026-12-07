"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, House, RotateCcw } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { t } = useTranslation();

  useEffect(() => {
    // The digest is the only identifier Vercel logs share with the browser.
    console.error("[error-boundary]", error.digest ?? "no-digest");
  }, [error.digest]);

  return (
    <main
      id="main"
      className="relative flex min-h-[70vh] flex-col items-center justify-center px-6 text-center"
    >
      <div className="pointer-events-none absolute inset-0 glow" />
      <div className="relative max-w-md">
        <span className="mx-auto grid size-12 place-items-center rounded-2xl border border-danger/30 bg-danger/10 text-danger">
          <AlertTriangle className="size-5" />
        </span>
        <h1 className="mt-5 text-2xl font-semibold tracking-tight">{t("error.title")}</h1>
        <p className="mt-2 text-sm text-muted">{t("error.description")}</p>
        {error.digest ? (
          <p className="mt-4 font-mono text-[11px] text-[#7A7A85]">
            {t("error.digest", { digest: error.digest })}
          </p>
        ) : null}
        <div className="mt-7 flex flex-col justify-center gap-2 sm:flex-row">
          <Button type="button" onClick={reset}>
            <RotateCcw /> {t("error.retry")}
          </Button>
          <Button asChild variant="secondary">
            <Link href="/">
              <House /> {t("error.home")}
            </Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
