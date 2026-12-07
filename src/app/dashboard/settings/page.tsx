import type { Metadata } from "next";
import Link from "next/link";
import { Database, Languages, ShieldAlert, ShieldCheck, UserRound } from "lucide-react";
import { Github } from "@/components/icons/github-icon";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { AutoSyncForm } from "@/components/dashboard/auto-sync-form";
import { DisconnectButton } from "@/components/dashboard/disconnect-button";
import { LanguageSelector } from "@/components/i18n/language-selector";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getServerI18n } from "@/i18n/server";
import { createFormatters } from "@/i18n/format";
import { translationCoverage } from "@/i18n/coverage";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerI18n();
  return { title: t("settings.title") };
}

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const user = await requireUser();
  const { t, locale } = await getServerI18n();
  const { dateTime } = createFormatters(locale);
  const coverage = translationCoverage();
  const [account, counts] = await Promise.all([
    db.user.findUnique({
      where: { id: user.id },
      include: { connection: true, _count: { select: { skins: true, deployments: true } } },
    }),
    db.skin.count({ where: { userId: user.id } }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium uppercase tracking-[0.16em] text-accent">{t("settings.eyebrow")}</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">{t("settings.title")}</h1>
        <p className="mt-1.5 text-sm text-muted">{t("settings.subtitle")}</p>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UserRound className="size-4 text-accent" /> {t("settings.account")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-4">
                {user.avatar ? (
                  // eslint-disable-next-line @next/next/no-img-element -- remote README/avatar images have no intrinsic size and must not go through the image optimizer
                  <img
                    src={user.avatar}
                    alt={user.username}
                    width={56}
                    height={56}
                    className="size-14 rounded-full border border-border"
                  />
                ) : null}
                <div>
                  <p className="text-sm font-medium">{user.name ?? user.username}</p>
                  <p className="text-xs text-muted">@{user.username}</p>
                  <p className="mt-0.5 text-[11px] text-[#7A7A85]">
                    {t("settings.joined", { date: dateTime(account?.createdAt ?? null) ?? t("common.never") })}
                  </p>
                </div>
              </div>

              <dl className="grid gap-2 text-xs">
                <div className="flex items-center justify-between border-t border-border pt-2">
                  <dt className="text-muted">{t("settings.email")}</dt>
                  <dd>{user.email ?? t("common.none")}</dd>
                </div>
                <div className="flex items-center justify-between border-t border-border pt-2">
                  <dt className="text-muted">{t("settings.location")}</dt>
                  <dd>{user.location ?? "—"}</dd>
                </div>
                <div className="flex items-center justify-between border-t border-border pt-2">
                  <dt className="text-muted">{t("settings.savedSkins")}</dt>
                  <dd>{counts}</dd>
                </div>
                <div className="flex items-center justify-between border-t border-border pt-2">
                  <dt className="text-muted">{t("settings.deployments")}</dt>
                  <dd>{account?._count.deployments ?? 0}</dd>
                </div>
              </dl>

              <p className="text-[11px] text-[#7A7A85]">
                {t("settings.profileFromGithub")}{" "}
                <Link href="/dashboard/integration" className="underline hover:text-muted">
                  {t("settings.syncThem")}
                </Link>{" "}
                {t("settings.fromIntegrationPage")}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t("settings.publishing")}</CardTitle>
            </CardHeader>
            <CardContent>
              <AutoSyncForm initial={user.autoSync} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="size-4 text-accent" /> {t("settings.dataPrivacy")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs leading-relaxed text-muted">
              <p>{t("settings.dataPrivacyBody")}</p>
              <ul className="space-y-1.5">
                <li className="flex gap-2">
                  <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-success" />
                  {t("settings.deletingSkin")}
                </li>
                <li className="flex gap-2">
                  <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-success" />
                  {t("settings.disconnecting")}
                </li>
                <li className="flex gap-2">
                  <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-success" />
                  {t("settings.publishedPublic")}
                </li>
              </ul>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Languages className="size-4 text-accent" /> {t("settings.languageTitle")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-xs leading-relaxed text-muted">{t("settings.languageDescription")}</p>
              <LanguageSelector variant="settings" />
              <div className="rounded-lg border border-border bg-black/20 p-2">
                <p className="text-[10px] uppercase tracking-wide text-muted">{t("settings.coverageTitle")}</p>
                <ul className="mt-1.5 grid grid-cols-2 gap-x-3 gap-y-1 text-[11px]">
                  {coverage.map((entry) => (
                    <li key={entry.code} className="flex items-center justify-between gap-2">
                      <span className="truncate text-muted">{entry.nativeName}</span>
                      <span
                        className={cn(
                          "font-mono tabular-nums",
                          entry.coverage === 100 ? "text-[#6EE7B7]" : "text-[#FCD34D]",
                        )}
                      >
                        {entry.coverage}%
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="mt-1.5 text-[10px] text-[#7A7A85]">{t("settings.coverageHint")}</p>
              </div>
              <p className="text-[11px] text-[#7A7A85]">{t("settings.rtlNotice")}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Github className="size-4" /> {t("settings.githubConnection")}
              </CardTitle>
              {account?.connection ? (
                <Badge variant="success">{t("common.connected")}</Badge>
              ) : (
                <Badge variant="warning">{t("common.disconnected")}</Badge>
              )}
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              {account?.connection ? (
                <>
                  <p className="flex items-center justify-between">
                    <span className="text-muted">{t("settings.account")}</span>
                    <span>@{account.connection.githubLogin}</span>
                  </p>
                  <p className="flex items-center justify-between">
                    <span className="text-muted">{t("settings.scopes")}</span>
                    <span className="font-mono text-[10px]">{account.connection.scopes}</span>
                  </p>
                  <Button asChild variant="secondary" size="sm" className="w-full">
                    <Link href="/dashboard/integration">{t("settings.manageConnection")}</Link>
                  </Button>
                </>
              ) : (
                <>
                  <p className="text-muted">{t("settings.notConnected")}</p>
                  <Button asChild size="sm" className="w-full">
                    <a href="/api/auth/github">
                      <Github /> {t("settings.connectGithub")}
                    </a>
                  </Button>
                </>
              )}
            </CardContent>
          </Card>

          <Card className="border-danger/25">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-danger">
                <ShieldAlert className="size-4" /> {t("settings.dangerZone")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-xs leading-relaxed text-muted">{t("settings.dangerBody")}</p>
              <DisconnectButton />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
