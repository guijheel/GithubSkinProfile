"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Download, Heart, Link2, Loader2, Rocket, Shield, Sparkles, Star } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  applyTheme,
  duplicateTheme,
  rateTheme,
  toggleThemeLike,
} from "@/server/actions/themes";
import { themeExportUrl } from "@/lib/themes/urls";
import { cn } from "@/lib/utils";

export function ThemePublicActions({
  themeId,
  slug,
  isOwn,
  initialLiked,
  initialLikes,
  initialRating,
  initialRatingCount,
  myRating,
  signedIn,
  activeSkinId,
}: {
  themeId: string;
  slug: string;
  isOwn: boolean;
  initialLiked: boolean;
  initialLikes: number;
  initialRating: number;
  initialRatingCount: number;
  myRating: number | null;
  signedIn: boolean;
  activeSkinId: string | null;
}) {
  const router = useRouter();
  const [liked, setLiked] = useState(initialLiked);
  const [likes, setLikes] = useState(initialLikes);
  const [rating, setRating] = useState(initialRating);
  const [ratingCount, setRatingCount] = useState(initialRatingCount);
  const [mine, setMine] = useState(myRating);
  const [pending, setPending] = useState<string | null>(null);

  async function importToLibrary() {
    setPending("import");
    const response = await duplicateTheme(themeId);
    setPending(null);
    if (!response.ok || !response.data) {
      toast.error(response.ok ? "Could not import this theme." : response.error);
      return;
    }
    toast.success("Theme added to your library");
    router.push(`/dashboard/themes/${response.data.id}`);
  }

  async function apply() {
    setPending("apply");
    const response = await applyTheme({
      source: themeId,
      skinId: activeSkinId ?? undefined,
    });
    setPending(null);
    if (!response.ok || !response.data) {
      toast.error(response.ok ? "Could not apply this theme." : response.error);
      return;
    }
    toast.success(
      activeSkinId
        ? "Theme applied — your texts and widgets were preserved"
        : "Skin created — customize it in the Skin Editor",
    );
    router.push(`/dashboard/editor/${response.data.skinId}`);
  }

  async function like() {
    setPending("like");
    const response = await toggleThemeLike(themeId);
    setPending(null);
    if (!response.ok) {
      toast.error(response.error);
      return;
    }
    setLiked(response.data?.liked ?? false);
    setLikes((count) => count + (response.data?.liked ? 1 : -1));
    router.refresh();
  }

  async function rate(value: number) {
    setPending(`rate-${value}`);
    const response = await rateTheme(themeId, value);
    setPending(null);
    if (!response.ok) {
      toast.error(response.error);
      return;
    }
    const previous = mine;
    setMine(value);
    if (previous) {
      setRating((rating * ratingCount - previous + value) / Math.max(ratingCount, 1));
    } else {
      const nextCount = ratingCount + 1;
      setRating((rating * ratingCount + value) / nextCount);
      setRatingCount(nextCount);
    }
    toast.success("Rating saved");
    router.refresh();
  }

  return (
    <div className="space-y-4">
      {signedIn ? (
        isOwn ? (
          <Button asChild size="lg" className="w-full">
            <Link href={`/dashboard/themes/${themeId}`}>Edit in Theme Builder</Link>
          </Button>
        ) : (
          <div className="space-y-2">
            <Button
              type="button"
              size="lg"
              className="w-full"
              onClick={importToLibrary}
              disabled={pending === "import"}
            >
              {pending === "import" ? <Loader2 className="animate-spin" /> : <Sparkles />} Add to my
              themes
            </Button>
            <Button
              type="button"
              variant="secondary"
              className="w-full"
              onClick={apply}
              disabled={pending === "apply"}
            >
              {pending === "apply" ? <Loader2 className="animate-spin" /> : <Rocket />}{" "}
              {activeSkinId ? "Apply to my active skin" : "Create a skin from this theme"}
            </Button>
          </div>
        )
      ) : (
        <Button asChild size="lg" className="w-full">
          <a href={`/api/auth/github?next=/theme/${slug}`}>Sign in to add to your themes</a>
        </Button>
      )}

      <div className="grid grid-cols-3 gap-2">
        <Button asChild variant="secondary" size="sm">
          <a href={themeExportUrl(themeId, "json")}>
            <Download /> JSON
          </a>
        </Button>
        <Button asChild variant="secondary" size="sm">
          <a href={themeExportUrl(themeId, "zip")}>
            <Download /> ZIP
          </a>
        </Button>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(window.location.href);
              toast.success("Share link copied");
            } catch {
              toast.error("Could not copy the link.");
            }
          }}
        >
          <Link2 /> Share
        </Button>
      </div>

      <div className="flex items-center justify-between rounded-xl border border-border p-3">
        <button
          type="button"
          onClick={like}
          disabled={!signedIn || pending === "like"}
          aria-pressed={liked}
          className={cn(
            "inline-flex items-center gap-2 text-xs transition",
            liked ? "text-[#FB7185]" : "text-muted hover:text-foreground",
          )}
        >
          <Heart className={cn("size-4", liked && "fill-current")} />
          {likes} like{likes === 1 ? "" : "s"}
        </button>
        <span className="text-[11px] text-muted">{rating ? rating.toFixed(1) : "—"} / 5</span>
      </div>

      <div className="rounded-xl border border-border p-3">
        <p className="text-[11px] uppercase tracking-wider text-muted">Rate this theme</p>
        <div className="mt-2 flex gap-1">
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              disabled={!signedIn || pending?.startsWith("rate")}
              onClick={() => rate(value)}
              aria-label={`Rate ${value} out of 5`}
              className="p-0.5"
            >
              <Star
                className={cn(
                  "size-5 transition",
                  (mine ?? 0) >= value
                    ? "fill-[#FBBF24] text-[#FBBF24]"
                    : "text-[#3F3F46] hover:text-[#7A7A85]",
                )}
              />
            </button>
          ))}
        </div>
        {!signedIn ? (
          <p className="mt-2 text-[11px] text-muted">Sign in to rate this theme.</p>
        ) : (
          <p className="mt-2 text-[11px] text-muted">
            {ratingCount} rating{ratingCount === 1 ? "" : "s"}
            {mine ? " · your rating is saved" : ""}
          </p>
        )}
      </div>

      <p className="flex items-center gap-1.5 text-[10px] leading-relaxed text-[#7A7A85]">
        <Shield className="size-3" /> Importing never executes code. License and attribution are
        preserved in the exported files.
      </p>
    </div>
  );
}
