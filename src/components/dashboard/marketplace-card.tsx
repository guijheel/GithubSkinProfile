"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Download, ExternalLink, Heart, Loader2, UserRound } from "lucide-react";
import { toast } from "sonner";
import { TemplateThumbnail } from "@/components/template-thumbnail";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { SkinTemplate } from "@/lib/skin/templates";
import { installSkin, toggleSkinLike } from "@/server/actions/skins";
import { cn } from "@/lib/utils";

export type MarketplaceSkin = {
  id: string;
  name: string;
  description: string | null;
  slug: string;
  installs: number;
  updatedAt: Date | string;
  config: SkinTemplate["config"];
  author: { username: string; avatar: string | null };
  likes: number;
  likedByMe: boolean;
  isOwn: boolean;
};

export function MarketplaceCard({ skin }: { skin: MarketplaceSkin }) {
  const router = useRouter();
  const [liked, setLiked] = useState(skin.likedByMe);
  const [likes, setLikes] = useState(skin.likes);
  const [likePending, setLikePending] = useState(false);
  const [installPending, setInstallPending] = useState(false);

  async function like() {
    if (likePending) return;
    setLikePending(true);
    const response = await toggleSkinLike(skin.id);
    setLikePending(false);
    if (!response.ok) {
      toast.error(response.error);
      return;
    }
    setLiked(response.data?.liked ?? false);
    setLikes((count) => count + (response.data?.liked ? 1 : -1));
  }

  async function install() {
    setInstallPending(true);
    const response = await installSkin(skin.id);
    setInstallPending(false);
    if (!response.ok) {
      toast.error(response.error);
      return;
    }
    toast.success("Skin added to your library");
    router.push(`/dashboard/editor/${response.data?.id}`);
  }

  const template: SkinTemplate = {
    id: skin.id,
    name: skin.name,
    description: skin.description ?? "",
    category: "Creative",
    tags: [],
    config: skin.config,
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card transition hover:border-[#3F3F46]">
      <Link href={`/s/${skin.slug}`} target="_blank" className="block">
        <TemplateThumbnail template={template} className="h-40" />
      </Link>
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Link
              href={`/s/${skin.slug}`}
              target="_blank"
              className="flex items-center gap-1 text-sm font-semibold hover:underline"
            >
              {skin.name} <ExternalLink className="size-3 text-muted" />
            </Link>
            <p className="mt-1 flex items-center gap-1.5 text-[11px] text-muted">
              {skin.author.avatar ? (
                // eslint-disable-next-line @next/next/no-img-element -- remote README/avatar images have no intrinsic size and must not go through the image optimizer
                <img
                  src={skin.author.avatar}
                  alt=""
                  width={16}
                  height={16}
                  className="size-4 rounded-full"
                />
              ) : (
                <UserRound className="size-3.5" />
              )}
              @{skin.author.username}
            </p>
          </div>
          {skin.isOwn ? <Badge variant="accent">Yours</Badge> : null}
        </div>

        <p className="mt-2 line-clamp-2 min-h-[2.5rem] text-xs leading-relaxed text-muted">
          {skin.description ?? "No description."}
        </p>

        <div className="mt-3 flex items-center justify-between text-[11px] text-muted">
          <span className="flex gap-1.5">
            {[skin.config.theme.accent, skin.config.theme.badge, skin.config.theme.background].map(
              (color) => (
                <span
                  key={color}
                  className="size-3 rounded-full border border-white/10"
                  style={{ background: color }}
                />
              ),
            )}
          </span>
          <span>{skin.installs} installs</span>
        </div>

        <div className="mt-4 flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            className="flex-1"
            onClick={install}
            disabled={skin.isOwn || installPending}
          >
            {installPending ? <Loader2 className="animate-spin" /> : <Download />}
            {skin.isOwn ? "In your library" : "Install skin"}
          </Button>
          <button
            type="button"
            onClick={like}
            disabled={likePending}
            aria-pressed={liked}
            aria-label={liked ? "Unlike skin" : "Like skin"}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs transition",
              liked
                ? "border-[#F43F5E]/40 bg-[#F43F5E]/10 text-[#FB7185]"
                : "border-border text-muted hover:text-foreground",
            )}
          >
            <Heart className={cn("size-3.5", liked && "fill-current")} />
            {likes}
          </button>
        </div>
      </div>
    </div>
  );
}
