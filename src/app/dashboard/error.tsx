"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, House, RotateCcw } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { t } = useTranslation();

  useEffect(() => {
    console.error("[dashboard-error-boundary]", error.digest ?? "no-digest");
  }, [error.digest]);

  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-border bg-card p-8 text-center">
      <span className="mx-auto grid size-11 place-items-center rounded-xl border border-danger/30 bg-danger/10 text-danger">
        <AlertTriangle className="size-5" />
      </span>
      <h1 className="mt-4 text-lg font-semibold">{t("error.dashboardTitle")}</h1>
      <p className="mt-2 text-sm text-muted">{t("error.description")}</p>
      {error.digest ? (
        <p className="mt-3 font-mono text-[11px] text-[#7A7A85]">
          {t("error.digest", { digest: error.digest })}
        </p>
      ) : null}
      <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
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
  );
}
