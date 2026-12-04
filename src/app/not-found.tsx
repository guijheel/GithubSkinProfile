import Link from "next/link";
import { ArrowLeft, Search } from "lucide-react";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { getServerI18n } from "@/i18n/server";

export default async function NotFound() {
  const { t } = await getServerI18n();

  return (
    <main id="main" className="relative flex min-h-screen flex-col items-center justify-center px-6">
      <div className="pointer-events-none absolute inset-0 glow" />
      <div className="relative text-center">
        <Link href="/" aria-label={t("notFound.backHome")}>
          <Logo variant="horizontal" className="h-10" />
        </Link>
        <p className="mt-10 font-mono text-6xl font-semibold text-accent">404</p>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight">{t("notFound.title")}</h1>
        <p className="mx-auto mt-2 max-w-sm text-sm text-muted">{t("notFound.body")}</p>
        <div className="mt-7 flex flex-col justify-center gap-2 sm:flex-row">
          <Button asChild variant="secondary">
            <Link href="/">
              <ArrowLeft /> {t("notFound.backHome")}
            </Link>
          </Button>
          <Button asChild>
            <Link href="/dashboard/templates">
              <Search /> {t("notFound.browseTemplates")}
            </Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
