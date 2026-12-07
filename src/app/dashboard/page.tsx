import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Boxes,
  ExternalLink,
  FileText,
  GitCommitHorizontal,
  Layers,
  Palette,
  Rocket,
  Store,
  History,
  Users,
} from "lucide-react";
import { getDashboardData, getSkinVersions } from "@/lib/queries";
import { requireUser } from "@/lib/session";
import { renderReadme } from "@/lib/skin/render";
import { GithubPreview } from "@/components/github-preview";
import { ApplyToGithub } from "@/components/dashboard/apply-to-github";
import { NewSkinButton } from "@/components/dashboard/new-skin-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TemplateThumbnail } from "@/components/template-thumbnail";
import { SKIN_TEMPLATES } from "@/lib/skin/templates";
import { getServerI18n } from "@/i18n/server";
import { createFormatters } from "@/i18n/format";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerI18n();
  return { title: t("nav.overview") };
}

export default async function OverviewPage() {
  const user = await requireUser();
  const { t, locale } = await getServerI18n();
  const { relative, dateTime } = createFormatters(locale);
  const { skins, activeSkin, deployments, versions } = await getDashboardData(user.id);
  const activeVersions = activeSkin ? await getSkinVersions(user.id, activeSkin.id) : [];

  const readme = activeSkin
    ? renderReadme(activeSkin.config, {
        username: user.username,
        name: user.name,
        avatar: user.avatar,
        bio: user.bio,
        location: user.location,
        blog: user.blog,
        email: user.email,
      })
    : "";

  const successDeployments = deployments.filter((deployment) => deployment.status === "success");

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-accent">
            {t("dashboard.eyebrow")}
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
            {t("dashboard.welcome", { name: user.name?.split(" ")[0] ?? user.username })}
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            {activeSkin
              ? t("dashboard.activeSkinIs", { name: activeSkin.name })
              : t("dashboard.createFirstSkin")}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <NewSkinButton variant="secondary" />
          {activeSkin ? <ApplyToGithub skinId={activeSkin.id} /> : null}
        </div>
      </div>

      {/* Stats */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={Palette}
          label={t("dashboard.activeSkin")}
          value={activeSkin?.name ?? t("dashboard.noneYet")}
          detail={
            activeSkin
              ? t("dashboard.updatedAgo", { time: relative(activeSkin.updatedAt) ?? "" })
              : t("dashboard.pickTemplate")
          }
        />
        <StatCard
          icon={Layers}
          label={t("dashboard.savedSkins")}
          value={String(skins.length)}
          detail={t("dashboard.publishedCount", { count: skins.filter((skin) => skin.isPublic).length })}
        />
        <StatCard
          icon={GitCommitHorizontal}
          label={t("dashboard.deployments")}
          value={String(successDeployments.length)}
          detail={
            deployments[0]
              ? t("dashboard.lastDeployed", {
                  time: relative(deployments[0].deployedAt ?? deployments[0].createdAt) ?? "",
                })
              : t("dashboard.neverPublished")
          }
        />
        <StatCard
          icon={FileText}
          label={t("dashboard.versionSnapshots")}
          value={String(versions)}
          detail={
            activeVersions[0]
              ? t("dashboard.latestVersion", { version: activeVersions[0].version })
              : t("dashboard.noBackups")
          }
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          {/* Profile preview */}
          <Card className="overflow-hidden">
            <CardHeader className="flex-row items-center justify-between">
              <div>
                <CardTitle>{t("dashboard.githubPreview")}</CardTitle>
                <p className="mt-1 text-xs text-muted">{t("dashboard.githubPreviewHint")}</p>
              </div>
              <Button asChild variant="ghost" size="sm">
                <a
                  href={`https://github.com/${user.username}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  GitHub <ExternalLink />
                </a>
              </Button>
            </CardHeader>
            <CardContent>
              <div className="mb-4 flex flex-wrap items-center gap-4 rounded-xl border border-border bg-surface/60 p-4">
                {user.avatar ? (
                  // eslint-disable-next-line @next/next/no-img-element -- remote README/avatar images have no intrinsic size and must not go through the image optimizer
                  <img
                    src={user.avatar}
                    alt={user.username}
                    width={48}
                    height={48}
                    className="size-12 rounded-full border border-border"
                  />
                ) : null}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">
                    {user.name ?? user.username}{" "}
                    <span className="font-normal text-muted">@{user.username}</span>
                  </p>
                  <p className="line-clamp-1 text-xs text-muted">
                    {user.bio ?? t("dashboard.noBio")}
                  </p>
                </div>
                <div className="flex gap-4 text-center text-xs">
                  <div>
                    <p className="font-semibold">{user.followers}</p>
                    <p className="text-[10px] text-muted">{t("dashboard.followers")}</p>
                  </div>
                  <div>
                    <p className="font-semibold">{user.following}</p>
                    <p className="text-[10px] text-muted">{t("dashboard.following")}</p>
                  </div>
                  <div>
                    <p className="font-semibold">{user.publicRepos}</p>
                    <p className="text-[10px] text-muted">{t("dashboard.repos")}</p>
                  </div>
                </div>
              </div>

              {activeSkin ? (
                <GithubPreview
                  profile={{
                    username: user.username,
                    name: user.name ?? user.username,
                    avatar: user.avatar ?? `https://avatars.githubusercontent.com/${user.username}`,
                    bio: user.bio ?? "",
                    location: user.location ?? "",
                    followers: user.followers,
                    following: user.following,
                    repos: user.publicRepos,
                  }}
                  readme={readme}
                  compact
                />
              ) : (
                <div className="rounded-xl border border-dashed border-border p-8 text-center">
                  <Rocket className="mx-auto size-6 text-accent" />
                  <p className="mt-3 text-sm font-medium">{t("dashboard.blankCanvas")}</p>
                  <p className="mx-auto mt-1 max-w-sm text-xs text-muted">
                    {t("dashboard.blankCanvasHint", { count: SKIN_TEMPLATES.length })}
                  </p>
                  <div className="mt-4 flex justify-center gap-2">
                    <Button asChild size="sm" variant="secondary">
                      <Link href="/dashboard/templates">{t("dashboard.browseTemplates")}</Link>
                    </Button>
                    <NewSkinButton size="sm" label={t("dashboard.blankSkin")} />
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent deployments */}
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>{t("dashboard.recentDeployments")}</CardTitle>
              <Button asChild variant="ghost" size="sm">
                <Link href="/dashboard/deployments">
                  {t("common.viewAll")} <ArrowRight />
                </Link>
              </Button>
            </CardHeader>
            <CardContent>
              {deployments.length === 0 ? (
                <p className="text-sm text-muted">{t("dashboard.noDeploymentYet")}</p>
              ) : (
                <ul className="divide-y divide-border">
                  {deployments.map((deployment) => (
                    <li key={deployment.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                      <span
                        className={`size-2 rounded-full ${
                          deployment.status === "success" ? "bg-success" : "bg-danger"
                        }`}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm">
                          {deployment.skin?.name ?? t("dashboard.deletedSkin")}
                          <span className="ml-2 font-mono text-[11px] text-muted">
                            {deployment.commitSha?.slice(0, 7) ?? t("dashboard.failed")}
                          </span>
                        </p>
                        <p className="text-[11px] text-muted">
                          {deployment.repository} ·{" "}
                          {relative(deployment.deployedAt ?? deployment.createdAt)}
                        </p>
                      </div>
                      <Badge variant={deployment.status === "success" ? "success" : "danger"}>
                        {deployment.status}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          {/* Active skin */}
          {activeSkin ? (
            <Card className="overflow-hidden">
              <CardHeader className="flex-row items-center justify-between">
                <CardTitle>{t("dashboard.activeSkin")}</CardTitle>
                <Badge variant="success">{t("dashboard.liveConfig")}</Badge>
              </CardHeader>
              <div className="px-0">
                <TemplateThumbnail
                  template={{
                    id: activeSkin.id,
                    name: activeSkin.name,
                    description: activeSkin.description ?? "",
                    category: "Creative",
                    tags: [],
                    config: activeSkin.config,
                  }}
                  className="mx-5 h-36 rounded-xl border border-border"
                />
              </div>
              <CardContent className="space-y-4 pt-4">
                <div>
                  <p className="text-sm font-medium">{activeSkin.name}</p>
                  <p className="mt-1 line-clamp-2 text-xs text-muted">
                    {activeSkin.description ?? t("dashboard.noDescription")}
                  </p>
                </div>
                <div className="flex items-center justify-between text-[11px] text-muted">
                  <span>
                    {t("dashboard.lastEdited", {
                      date: dateTime(activeSkin.updatedAt) ?? t("common.never"),
                    })}
                  </span>
                  <div className="flex gap-1.5">
                    {[
                      activeSkin.config.theme.accent,
                      activeSkin.config.theme.badge,
                      activeSkin.config.theme.background,
                    ].map((color) => (
                      <span
                        key={color}
                        className="size-3.5 rounded-full border border-white/10"
                        style={{ background: color }}
                      />
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Button asChild variant="secondary" size="sm">
                    <Link href={`/dashboard/editor/${activeSkin.id}`}>{t("dashboard.editSkin")}</Link>
                  </Button>
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/dashboard/readme-builder?skin=${activeSkin.id}`}>{t("dashboard.readme")}</Link>
                  </Button>
                </div>
                <ApplyToGithub skinId={activeSkin.id} size="sm" className="w-full" />
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle>{t("dashboard.noActiveSkin")}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted">{t("dashboard.chooseTemplate")}</p>
                <NewSkinButton variant="secondary" size="sm" label={t("dashboard.createSkin")} />
              </CardContent>
            </Card>
          )}

          {/* GitHub connection */}
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>{t("dashboard.githubConnection")}</CardTitle>
              <Badge variant="success">{t("common.connected")}</Badge>
            </CardHeader>
            <CardContent className="space-y-3 text-xs text-muted">
              <p className="flex items-center justify-between">
                <span>{t("dashboard.account")}</span>
                <span className="font-medium text-foreground">@{user.username}</span>
              </p>
              <p className="flex items-center justify-between">
                <span>{t("dashboard.lastProfileSync")}</span>
                <span className="text-foreground">{relative(user.lastSyncedAt) ?? t("common.never")}</span>
              </p>
              <p className="flex items-center gap-1.5">
                <Users className="size-3.5" /> {t("dashboard.scopesLimited")}
              </p>
              <Button asChild variant="secondary" size="sm" className="w-full">
                <Link href="/dashboard/integration">{t("dashboard.manageIntegration")}</Link>
              </Button>
            </CardContent>
          </Card>

          {/* Quick links */}
          <div className="grid grid-cols-2 gap-2">
            <QuickLink href="/dashboard/templates" icon={Layers} label={t("dashboard.templates")} />
            <QuickLink href="/dashboard/themes" icon={Palette} label={t("nav.themeStudio")} />
            <QuickLink href="/dashboard/widgets" icon={Boxes} label={t("dashboard.widgets")} />
            <QuickLink href="/dashboard/marketplace" icon={Store} label={t("dashboard.marketplace")} />
            <QuickLink href="/dashboard/readme-builder" icon={FileText} label={t("dashboard.readmeAI")} />
            <QuickLink href="/dashboard/deployments" icon={History} label={t("nav.deployments")} />
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  detail,
}: {
  icon: typeof Palette;
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <div className="panel p-4">
      <div className="flex items-center gap-2 text-[11px] uppercase tracking-wider text-muted">
        <Icon className="size-3.5 text-accent" /> {label}
      </div>
      <p className="mt-2 truncate text-lg font-semibold tracking-tight">{value}</p>
      <p className="mt-0.5 truncate text-[11px] text-[#7A7A85]">{detail}</p>
    </div>
  );
}

function QuickLink({
  href,
  icon: Icon,
  label,
}: {
  href: string;
  icon: typeof Rocket;
  label: string;
}) {
  return (
    <Link
      href={href}
      className="group flex items-center gap-2 rounded-xl border border-border bg-card p-3 text-xs font-medium transition hover:border-[#3F3F46] hover:bg-[#1C1C21]"
    >
      <Icon className="size-4 text-muted transition group-hover:text-accent" />
      {label}
    </Link>
  );
}

