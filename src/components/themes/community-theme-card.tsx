"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Download, Eye, ExternalLink, Heart, Loader2, Sparkles, Star } from "lucide-react";
import { toast } from "sonner";
import { ThemeThumbnail } from "@/components/themes/theme-thumbnail";
import { ThemePreviewDialog } from "@/components/themes/theme-preview-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { ThemeDocument } from "@/lib/themes/schema";
import { categoryLabel } from "@/lib/themes/schema";
import { duplicateTheme, toggleThemeLike } from "@/server/actions/themes";
import { cn } from "@/lib/utils";

export type CommunityThemeItem = {
  id: string;
  name: string;
  description: string | null;
  slug: string;
  category: string;
  theme: ThemeDocument;
  version: string;
  likes: number;
  likedByMe: boolean;
  rating: number;
  ratingCount: number;
  installs: number;
  downloads: number;
  isOwn: boolean;
  author: { username: string; avatar: string | null };
};

export function CommunityThemeCard({ item }: { item: CommunityThemeItem }) {
  const router = useRouter();
  const [previewOpen, setPreviewOpen] = useState(false);
  const [liked, setLiked] = useState(item.likedByMe);
  const [likes, setLikes] = useState(item.likes);
  const [pending, setPending] = useState<string | null>(null);

  async function install() {
    setPending("apply");
    const response = await duplicateTheme(item.id);
    setPending(null);
    if (!response.ok || !response.data) {
      toast.error(response.ok ? "Could not install this theme." : response.error);
      return;
    }
    toast.success("Theme added to your library");
    router.push(`/dashboard/themes/${response.data.id}`);
  }

  async function like() {
    setPending("like");
    const response = await toggleThemeLike(item.id);
    setPending(null);
    if (!response.ok) {
      toast.error(response.error);
      return;
    }
    setLiked(response.data?.liked ?? false);
    setLikes((count) => count + (response.data?.liked ? 1 : -1));
  }

  return (
    <>
      <div className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card transition duration-300 hover:-translate-y-0.5 hover:border-[#4A4A55] hover:shadow-[0_24px_60px_-35px_rgba(124,92,252,0.5)]">
        <div className="relative overflow-hidden">
          <ThemeThumbnail theme={item.theme} className="h-44 transition duration-500 group-hover:scale-[1.02] sm:h-48" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-black/25" />
        </div>
        <div className="flex flex-1 flex-col p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <Link
                href={`/theme/${item.slug}`}
                className="flex items-center gap-1 truncate text-sm font-semibold hover:underline"
              >
                {item.name} <ExternalLink className="size-3 text-muted" />
              </Link>
              <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted">
                {item.author.avatar ? (
                  // eslint-disable-next-line @next/next/no-img-element -- remote README/avatar images have no intrinsic size and must not go through the image optimizer
                  <img
                    src={item.author.avatar}
                    alt=""
                    width={14}
                    height={14}
                    className="size-3.5 rounded-full"
                  />
                ) : null}
                @{item.author.username} · {categoryLabel(item.category)}
              </p>
            </div>
            {item.isOwn ? <Badge variant="accent">Yours</Badge> : null}
          </div>

          <p className="mt-2 line-clamp-2 min-h-[2.4rem] text-xs leading-relaxed text-muted">
            {item.description || "No description."}
          </p>

          <div className="mt-2 flex items-center gap-3 text-[11px] text-muted">
            <span className="flex items-center gap-1">
              <Star className="size-3 fill-[#FBBF24] text-[#FBBF24]" />
              {item.rating ? item.rating.toFixed(1) : "—"}
              <span className="text-[#7A7A85]">({item.ratingCount})</span>
            </span>
            <span>{item.installs} installs</span>
            <span>{item.downloads} downloads</span>
          </div>

          <div className="mt-auto flex gap-1.5 pt-3">
            <Button type="button" size="sm" className="flex-1" onClick={install} disabled={pending === "apply"}>
              {pending === "apply" ? <Loader2 className="animate-spin" /> : <Download />}
              Install
            </Button>
            <Button type="button" size="sm" variant="secondary" onClick={() => setPreviewOpen(true)}>
              <Eye /> Preview
            </Button>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={like}
              disabled={pending === "like"}
              aria-pressed={liked}
              aria-label={liked ? "Unlike theme" : "Like theme"}
              className={cn(liked && "border-[#F43F5E]/40 text-[#FB7185]")}
            >
              <Heart className={cn(liked && "fill-current")} /> {likes}
            </Button>
          </div>
        </div>
      </div>

      <ThemePreviewDialog
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        theme={item.theme}
        name={item.name}
        description={item.description}
        footer={
          <>
            <Button asChild variant="ghost">
              <Link href={`/theme/${item.slug}`}>
                Public page <ExternalLink />
              </Link>
            </Button>
            <Button type="button" onClick={install} disabled={pending === "apply"}>
              {pending === "apply" ? <Loader2 className="animate-spin" /> : <Sparkles />} Install theme
            </Button>
          </>
        }
      />
    </>
  );
}
