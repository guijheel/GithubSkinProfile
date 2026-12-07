import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Heart, Pencil } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { GithubPreview } from "@/components/github-preview";
import { InstallSkinButton } from "@/components/public/install-skin-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getPublicSkinBySlug } from "@/lib/queries";
import { getCurrentUser } from "@/lib/session";
import { renderReadme } from "@/lib/skin/render";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const skin = await getPublicSkinBySlug(slug);
  if (!skin) {
    return { title: "Skin not found", robots: { index: false, follow: false } };
  }

  const canonical = `/s/${encodeURIComponent(slug)}`;
  const title = `${skin.name} — GitHub skin by @${skin.author.username}`;
  const description =
    skin.description?.trim() ||
    `${skin.name} is a community GitHub profile skin by @${skin.author.username}, with a live README preview and one-click install.`;

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      type: "website",
      url: canonical,
      title,
      description,
      images: [{ url: "/branding/og-image.png", width: 1200, height: 630, alt: skin.name }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/branding/og-image.png"],
    },
  };
}

export default async function PublicSkinPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const user = await getCurrentUser();
  const skin = await getPublicSkinBySlug(slug, user?.id);
  if (!skin) notFound();

  const readme = renderReadme(skin.config, {
    username: skin.author.username,
    name: skin.config.identity.displayName || skin.author.username,
    avatar: skin.author.avatar,
    bio: skin.config.identity.bio,
    location: skin.config.identity.location,
    blog: skin.config.identity.website,
    email: skin.config.identity.email,
  });

  return (
    <div>
      <SiteHeader username={user?.username} />
      <main id="main" lang="en" className="container-page py-10">
        <Link
          href={user ? "/dashboard/marketplace" : "/"}
          className="inline-flex items-center gap-1.5 text-xs text-muted hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" /> {user ? "Back to marketplace" : "Back home"}
        </Link>

        <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0">
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight">{skin.name}</h1>
              <Badge variant="accent">Community skin</Badge>
            </div>
            <div className="rounded-2xl border border-border bg-[#0D1117] p-2">
              <GithubPreview
                profile={{
                  username: skin.author.username,
                  name: skin.config.identity.displayName || skin.author.username,
                  avatar:
                    skin.author.avatar ??
                    `https://avatars.githubusercontent.com/${skin.author.username}`,
                  bio: skin.config.identity.bio,
                  location: skin.config.identity.location,
                  followers: 128,
                  following: 42,
                  repos: 24,
                }}
                readme={readme}
              />
            </div>
          </div>

          <div className="space-y-4">
            <Card>
              <CardContent className="space-y-4 pt-5 sm:pt-6">
                <div className="flex items-center gap-3">
                  {skin.author.avatar ? (
                    // eslint-disable-next-line @next/next/no-img-element -- remote README/avatar images have no intrinsic size and must not go through the image optimizer
                    <img
                      src={skin.author.avatar}
                      alt={skin.author.username}
                      width={40}
                      height={40}
                      loading="lazy"
                      decoding="async"
                      className="size-10 rounded-full border border-border"
                    />
                  ) : null}
                  <div>
                    <p className="text-sm font-medium">@{skin.author.username}</p>
                    <p className="text-[11px] text-muted">Creator</p>
                  </div>
                </div>

                <p className="text-sm leading-relaxed text-muted">
                  {skin.description ?? "This creator did not add a description."}
                </p>

                <div className="flex gap-4 text-xs text-muted">
                  <span className="flex items-center gap-1.5">
                    <Heart className="size-3.5" /> {skin.likes} likes
                  </span>
                  <span>{skin.installs} installs</span>
                </div>

                <div className="flex gap-1.5">
                  {[
                    skin.config.theme.accent,
                    skin.config.theme.badge,
                    skin.config.theme.background,
                    skin.config.theme.text,
                  ].map((color) => (
                    <span
                      key={color}
                      className="h-6 flex-1 rounded border border-white/10"
                      style={{ background: color }}
                    />
                  ))}
                </div>

                {!user ? (
                  <Button asChild size="lg" className="w-full">
                    <a href={`/api/auth/github?next=/s/${skin.slug}`}>
                      Sign in to install
                    </a>
                  </Button>
                ) : skin.isOwn ? (
                  <Button asChild size="lg" className="w-full" variant="secondary">
                    <Link href={`/dashboard/editor/${skin.id}`}>Open in editor</Link>
                  </Button>
                ) : (
                  <InstallSkinButton skinId={skin.id} />
                )}

                <Button asChild variant="ghost" size="sm" className="w-full">
                  <Link href="/dashboard/marketplace">Browse more skins</Link>
                </Button>
              </CardContent>
            </Card>

            <div className="rounded-xl border border-border bg-card p-4 text-xs leading-relaxed text-muted">
              <p className="flex items-center gap-1.5 font-medium text-foreground">
                <Pencil className="size-3.5" /> Fully editable
              </p>
              <p className="mt-1.5">
                Installing copies this skin into your library. Colors, sections and widgets remain
                editable, and nothing is published until you confirm.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
