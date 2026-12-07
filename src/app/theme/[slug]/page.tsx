import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Download, Layers, Star, Users } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { ThemePreview } from "@/components/themes/theme-preview";
import { ThemeSitePreview } from "@/components/themes/theme-site-preview";
import { ThemePublicActions } from "@/components/themes/theme-public-actions";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getPublicTheme } from "@/lib/themes/queries";
import { getCurrentUser } from "@/lib/session";
import { getActiveSkin } from "@/lib/queries";
import { categoryLabel } from "@/lib/themes/schema";
import { animationSummary, resolveAnimations } from "@/lib/themes/animations";
import { compositionEntry } from "@/lib/themes/catalog";
import {
  compatibilityLabel,
  templateCompatibility,
} from "@/lib/themes/compatibility";
import { buildThemeSite } from "@/lib/themes/site";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const theme = await getPublicTheme(slug);
  if (!theme) {
    return { title: "Theme not found", robots: { index: false, follow: false } };
  }

  const canonical = `/theme/${encodeURIComponent(slug)}`;
  const title = `${theme.name} — GitHub theme by @${theme.author.username}`;
  const description =
    theme.description?.trim() ||
    `${theme.name} is a community GitHub profile theme by @${theme.author.username}, with a live preview and a downloadable theme.json.`;

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      type: "website",
      url: canonical,
      title,
      description,
      images: [{ url: "/branding/og-image.png", width: 1200, height: 630, alt: theme.name }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/branding/og-image.png"],
    },
  };
}

export default async function PublicThemePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const user = await getCurrentUser();
  const theme = await getPublicTheme(slug, user?.id);
  if (!theme) notFound();
  const activeSkin = user ? await getActiveSkin(user.id) : null;
  const site = buildThemeSite(theme.theme, {
    name: theme.name,
    description: theme.description ?? "",
    author: theme.theme.author,
  });
  const animations = animationSummary(resolveAnimations(theme.theme));
  const composition = compositionEntry(theme.theme.layout.composition);
  const compatibility = templateCompatibility(theme.theme);

  return (
    <div>
      <SiteHeader username={user?.username} />
      <main id="main" lang="en" className="container-page py-10">
        <Link
          href={user ? "/dashboard/themes?tab=community" : "/#templates"}
          className="inline-flex items-center gap-1.5 text-xs text-muted hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" /> {user ? "Community themes" : "Back home"}
        </Link>

        <div className="mt-6 grid gap-8 xl:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-w-0">
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight">{theme.name}</h1>
              <Badge variant="accent">{categoryLabel(theme.category)}</Badge>
              <Badge>v{theme.version}</Badge>
            </div>
            <div className="rounded-2xl border border-border bg-[#0B0B0E] p-2">
              <ThemePreview theme={theme.theme} />
            </div>

            <div className="mt-6">
              <p className="mb-2 text-[11px] uppercase tracking-wider text-muted">
                GitHub Pages rendering
              </p>
              <ThemeSitePreview standalone={site.standalone} label={theme.name} />
            </div>
          </div>

          <div className="space-y-4">
            <Card>
              <CardContent className="space-y-4 pt-5 sm:pt-6">
                <div className="flex items-center gap-3">
                  {theme.author.avatar ? (
                    // eslint-disable-next-line @next/next/no-img-element -- remote README/avatar images have no intrinsic size and must not go through the image optimizer
                    <img
                      src={theme.author.avatar}
                      alt={theme.author.username}
                      width={44}
                      height={44}
                      loading="lazy"
                      decoding="async"
                      className="size-11 rounded-full border border-border"
                    />
                  ) : null}
                  <div>
                    <a
                      href={`https://github.com/${theme.author.username}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-sm font-medium hover:text-accent"
                    >
                      @{theme.author.username}
                    </a>
                    <p className="text-[11px] text-muted">Theme creator</p>
                  </div>
                </div>

                <p className="text-sm leading-relaxed text-muted">
                  {theme.description || "This creator did not add a description."}
                </p>

                <div className="flex flex-wrap gap-1.5">
                  {theme.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full border border-border px-2 py-0.5 text-[10px] text-muted"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>

                <div className="grid grid-cols-3 gap-2 text-center">
                  <Metric icon={Star} value={theme.rating ? theme.rating.toFixed(1) : "—"} label="rating" />
                  <Metric icon={Users} value={String(theme.installs)} label="installs" />
                  <Metric icon={Download} value={String(theme.downloads)} label="downloads" />
                </div>

                <ThemePublicActions
                  themeId={theme.id}
                  slug={theme.slug}
                  isOwn={theme.isOwn}
                  initialLiked={theme.likedByMe}
                  initialLikes={theme.likes}
                  initialRating={theme.rating}
                  initialRatingCount={theme.ratingCount}
                  myRating={theme.myRating}
                  signedIn={Boolean(user)}
                  activeSkinId={activeSkin?.id ?? null}
                />

                <p className="text-[11px] text-[#7A7A85]">
                  Published {formatDate(theme.createdAt)} · {theme.versionCount} saved version
                  {theme.versionCount === 1 ? "" : "s"} · license {theme.theme.license}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Layers className="size-4 text-accent" /> Rendering
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-[11px]">
                <div>
                  <p className="text-muted">Composition</p>
                  <p className="font-medium">{composition.label}</p>
                  <p className="text-muted">{composition.description}</p>
                </div>
                <div>
                  <p className="text-muted">Motion</p>
                  <p className="font-medium">{animations.preset} · {animations.cost} cost</p>
                  <p className="text-muted">
                    {[
                      animations.entrance,
                      animations.background,
                      ...animations.effects,
                      ...animations.interactions,
                    ]
                      .filter(Boolean)
                      .join(" · ") || "Static"}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <Badge variant={compatibility.pagesOnly ? "warning" : "success"}>
                    {compatibility.pagesOnly ? "3D · Pages only" : "README-safe"}
                  </Badge>
                  <Badge variant="accent">README: static fallback</Badge>
                </div>

                <div className="overflow-hidden rounded-lg border border-border">
                  <table className="w-full border-collapse text-left text-[10px]">
                    <caption className="sr-only">
                      Feature compatibility between the GitHub README and GitHub Pages
                    </caption>
                    <thead className="bg-white/[0.03] text-muted">
                      <tr>
                        <th scope="col" className="px-2 py-1.5 font-medium">
                          Feature
                        </th>
                        <th scope="col" className="px-2 py-1.5 font-medium">
                          README
                        </th>
                        <th scope="col" className="px-2 py-1.5 font-medium">
                          Pages
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {compatibility.rows.map((row) => (
                        <tr
                          key={row.id}
                          className="border-t border-border/70 align-top"
                          title={row.note}
                        >
                          <th
                            scope="row"
                            className="px-2 py-1.5 font-normal text-foreground/90"
                          >
                            {row.label}
                          </th>
                          <td
                            className={
                              row.readme === "yes"
                                ? "px-2 py-1.5 text-success"
                                : row.readme === "fallback"
                                  ? "px-2 py-1.5 text-[#FBBF24]"
                                  : "px-2 py-1.5 text-muted"
                            }
                          >
                            {compatibilityLabel(row.readme)}
                          </td>
                          <td
                            className={
                              row.pages === "yes"
                                ? "px-2 py-1.5 text-success"
                                : "px-2 py-1.5 text-muted"
                            }
                          >
                            {compatibilityLabel(row.pages)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="text-muted">{compatibility.readmeFallback}</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Layers className="size-4 text-accent" /> Design tokens
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-[11px]">
                {[
                  ["Primary", theme.theme.colors.primary],
                  ["Secondary", theme.theme.colors.secondary],
                  ["Accent", theme.theme.colors.accent],
                  ["Background", theme.theme.colors.background],
                  ["Text", theme.theme.colors.text],
                  ["Border", theme.theme.colors.border],
                  ["Font", theme.theme.typography.fontFamily],
                  ["Radius", `${theme.theme.components.borderRadius}px`],
                ].map(([label, value]) => (
                  <div key={label} className="flex items-center justify-between gap-2">
                    <span className="text-muted">{label}</span>
                    <span className="flex items-center gap-1.5 font-mono">
                      {label !== "Font" && label !== "Radius" ? (
                        <span
                          className="size-3 rounded-full border border-white/10"
                          style={{ background: value }}
                        />
                      ) : null}
                      {value}
                    </span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}

function Metric({
  icon: Icon,
  value,
  label,
}: {
  icon: typeof Star;
  value: string;
  label: string;
}) {
  return (
    <div className="rounded-lg border border-border p-2">
      <Icon className="mx-auto size-3.5 text-accent" />
      <p className="mt-1 text-sm font-semibold">{value}</p>
      <p className="text-[10px] text-muted">{label}</p>
    </div>
  );
}
