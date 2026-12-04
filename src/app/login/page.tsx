import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertTriangle, ArrowLeft, Check, Lock, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/logo";
import { Github } from "@/components/icons/github-icon";
import { Button } from "@/components/ui/button";
import { LanguageSelector } from "@/components/i18n/language-selector";
import { assertServerConfig } from "@/lib/env";
import { getCurrentUser } from "@/lib/session";
import { getServerI18n } from "@/i18n/server";
import { createFormatters } from "@/i18n/format";
import { I18nProvider } from "@/i18n/provider";
import { safeNextPath } from "@/lib/redirects";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerI18n();
  return {
    // The translated title already contains the brand; skip the "· GitSkin" template.
    title: { absolute: t("auth.title") },
    robots: { index: false, follow: false },
  };
}

const ERROR_KEYS = {
  oauth_not_configured: "errors.oauthNotConfigured",
  access_denied: "errors.accessDenied",
  invalid_state: "errors.invalidState",
  missing_code: "errors.missingCode",
  oauth_failed: "errors.oauthFailed",
  rate_limited: "errors.rateLimited",
} as const;

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const params = await searchParams;
  const user = await getCurrentUser();
  if (user && !params.error) redirect("/dashboard");

  const { t, locale } = await getServerI18n();
  const { list } = createFormatters(locale);
  const errorKey = params.error
    ? ERROR_KEYS[params.error as keyof typeof ERROR_KEYS]
    : undefined;
  const errorMessage = params.error ? (errorKey ? t(errorKey) : t("errors.generic")) : null;
  const next = safeNextPath(params.next);
  const missing = assertServerConfig();

  return (
    <main id="main" className="relative flex min-h-screen flex-col">
      <div className="pointer-events-none absolute inset-0 glow" />
      <div className="pointer-events-none absolute inset-0 grid-bg" />

      <div className="container-page relative flex flex-1 flex-col">
        <header className="flex h-20 items-center justify-between">
          <Link href="/" aria-label={t("auth.backHome")}>
            <Logo variant="horizontal" priority />
          </Link>
          <div className="flex items-center gap-2">
            <I18nProvider initialLocale={locale}>
              <LanguageSelector />
            </I18nProvider>
            <Button asChild variant="ghost" size="sm">
              <Link href="/">
                <ArrowLeft /> {t("auth.backHome")}
              </Link>
            </Button>
          </div>
        </header>

        <div className="flex flex-1 items-center justify-center py-12">
          <div className="w-full max-w-md">
            <div className="rounded-2xl border border-border bg-card/90 p-7 shadow-[0_40px_120px_-60px_rgba(124,92,252,0.5)] backdrop-blur sm:p-9">
              <span className="grid size-12 place-items-center rounded-2xl border border-border bg-[#0E0E11]">
                <Github className="size-6" />
              </span>
              <h1 className="mt-6 text-2xl font-semibold tracking-tight">{t("auth.title")}</h1>
              <p className="mt-2 text-sm leading-relaxed text-muted">{t("auth.subtitle")}</p>

              {errorMessage && (
                <div
                  role="alert"
                  className="mt-5 flex gap-3 rounded-lg border border-danger/30 bg-danger/10 p-3 text-xs leading-relaxed text-[#FCA5A5]"
                >
                  <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                  {errorMessage}
                </div>
              )}

              {missing.length > 0 && (
                <div
                  role="alert"
                  className="mt-5 rounded-lg border border-[#F59E0B]/30 bg-[#F59E0B]/10 p-3 text-xs leading-relaxed text-[#FCD34D]"
                >
                  <p className="font-medium">{t("auth.setupRequired")}</p>
                  <p className="mt-1 text-[#FDE68A]/80">
                    {t("auth.missingEnv", { vars: list(missing) })}
                  </p>
                </div>
              )}

              <Button asChild size="lg" className="mt-6 w-full">
                <a href={`/api/auth/github?next=${encodeURIComponent(next)}`}>
                  <Github /> {t("auth.continueWithGithub")}
                </a>
              </Button>

              <ul className="mt-6 space-y-2.5 text-xs text-muted">
                {[
                  [Lock, t("auth.passwordNote")],
                  [ShieldCheck, t("auth.scopesNote")],
                  [Check, t("auth.revokeNote")],
                ].map(([Icon, label]) => {
                  const ItemIcon = Icon as typeof Lock;
                  return (
                    <li key={label as string} className="flex items-center gap-2.5">
                      <ItemIcon className="size-3.5 text-success" />
                      {label as string}
                    </li>
                  );
                })}
              </ul>
            </div>

            <p className="mt-5 text-center text-xs text-[#7A7A85]">
              {t("auth.agreePrefix")}{" "}
              <Link href="/docs#privacy" className="text-muted underline-offset-4 hover:underline">
                {t("auth.privacyNotes")}
              </Link>{" "}
              {t("auth.agreeSuffix")}
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
