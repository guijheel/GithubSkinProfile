"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  Check,
  Copy,
  Download,
  Eye,
  Globe2,
  Link2,
  Loader2,
  Lock,
  MoreHorizontal,
  Pencil,
  Sparkles,
  Star,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { ThemeThumbnail } from "@/components/themes/theme-thumbnail";
import { ThemePreviewDialog } from "@/components/themes/theme-preview-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { ThemeDocument } from "@/lib/themes/schema";
import { categoryLabel } from "@/lib/themes/schema";
import { compositionEntry } from "@/lib/themes/catalog";
import { templateCompatibility } from "@/lib/themes/compatibility";
import { themeExportUrl } from "@/lib/themes/urls";
import { formatDate } from "@/lib/utils";
import {
  applyTheme,
  deleteTheme,
  duplicateTheme,
  publishThemeToGithub,
  setDefaultTheme,
  setThemeVisibility,
  toggleThemeFavorite,
} from "@/server/actions/themes";

export type LibraryThemeItem = {
  source: string;
  id: string | null;
  name: string;
  description: string | null;
  category: string;
  tags: string[];
  theme: ThemeDocument;
  version: string;
  author: string;
  createdAt: string | null;
  isOwn: boolean;
  isBuiltin: boolean;
  isFavorite: boolean;
  isDefault: boolean;
  isPublic: boolean;
  slug: string | null;
  installs: number;
  downloads: number;
};

export function ThemeLibraryCard({
  item,
  activeSkinId,
}: {
  item: LibraryThemeItem;
  activeSkinId: string | null;
}) {
  const router = useRouter();
  const [previewOpen, setPreviewOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [pending, setPending] = useState<string | null>(null);
  const compatibility = templateCompatibility(item.theme);

  async function apply(skinId?: string) {
    setPending(skinId ? "skin" : "apply");
    const response = await applyTheme({ source: item.source, skinId });
    setPending(null);
    if (!response.ok || !response.data) {
      toast.error(response.ok ? "No skin was created." : response.error);
      return;
    }
    toast.success(
      skinId ? "Theme applied — content preserved" : "Skin created from theme",
    );
    setPreviewOpen(false);
    router.push(`/dashboard/editor/${response.data.skinId}`);
  }

  async function run(
    action: () => Promise<{ ok: boolean; error?: string }>,
    message: string,
    key: string,
  ) {
    setPending(key);
    const response = await action();
    setPending(null);
    setMenuOpen(false);
    if (!response.ok) {
      toast.error(response.error ?? "Something went wrong.");
      return;
    }
    toast.success(message);
    router.refresh();
  }

  async function duplicate() {
    setPending("duplicate");
    const response = await duplicateTheme(item.source);
    setPending(null);
    if (!response.ok || !response.data) {
      toast.error(response.ok ? "Could not duplicate." : response.error);
      return;
    }
    toast.success("Theme duplicated to your library");
    router.push(`/dashboard/themes/${response.data.id}`);
  }

  return (
    <>
      <div className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card transition duration-300 hover:-translate-y-0.5 hover:border-[#4A4A55] hover:shadow-[0_24px_60px_-35px_rgba(124,92,252,0.5)]">
        <div className="relative overflow-hidden">
          <ThemeThumbnail theme={item.theme} className="h-44 transition duration-500 group-hover:scale-[1.02] sm:h-48" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-black/25" />
          <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
            {item.isBuiltin ? <Badge variant="accent">Built-in</Badge> : null}
            {compatibility.pagesOnly ? (
              <Badge title={compatibility.headline}>3D · Pages only</Badge>
            ) : null}
            {item.isDefault ? (
              <Badge variant="success">
                <Check className="size-3" /> Default
              </Badge>
            ) : null}
            {item.isPublic ? (
              <Badge variant="accent">
                <Globe2 className="size-3" /> Community
              </Badge>
            ) : null}
          </div>

          <div className="absolute bottom-3 left-3">
            <span className="rounded-full bg-black/55 px-2 py-0.5 text-[10px] text-white/85 backdrop-blur">
              {compositionEntry(item.theme.layout.composition).label} · {item.theme.animations.preset}
            </span>
          </div>

          <div className="absolute right-3 top-3 flex items-center gap-1.5">
            {item.isOwn ? (
              <button
                type="button"
                onClick={() => run(() => toggleThemeFavorite(item.id ?? ""), item.isFavorite ? "Removed from favorites" : "Added to favorites", "favorite")}
                disabled={pending === "favorite"}
                aria-label={item.isFavorite ? "Remove from favorites" : "Add to favorites"}
                aria-pressed={item.isFavorite}
                className={`grid size-7 place-items-center rounded-lg border backdrop-blur transition ${
                  item.isFavorite
                    ? "border-[#FBBF24]/40 bg-[#FBBF24]/20 text-[#FBBF24]"
                    : "border-white/10 bg-black/40 text-white hover:bg-black/60"
                }`}
              >
                <Star className={`size-3.5 ${item.isFavorite ? "fill-current" : ""}`} />
              </button>
            ) : null}

            {item.isOwn ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen((value) => !value)}
                  aria-label={`Actions for ${item.name}`}
                  aria-expanded={menuOpen}
                  className="grid size-7 place-items-center rounded-lg border border-white/10 bg-black/40 text-white backdrop-blur transition hover:bg-black/60"
                >
                  <MoreHorizontal className="size-3.5" />
                </button>
                {menuOpen ? (
                  <div className="absolute right-0 top-9 z-20 w-56 rounded-xl border border-border bg-[#131317] p-1.5 shadow-2xl">
                    {!item.isDefault ? (
                      <MenuButton
                        icon={Check}
                        label="Set as default"
                        onClick={() => run(() => setDefaultTheme(item.id ?? ""), "Default theme updated", "default")}
                      />
                    ) : null}
                    <MenuButton
                      icon={item.isPublic ? Lock : Globe2}
                      label={item.isPublic ? "Remove from community" : "Publish to community"}
                      onClick={() =>
                        run(
                          () => setThemeVisibility(item.id ?? "", !item.isPublic),
                          item.isPublic ? "Theme unpublished" : "Theme published",
                          "visibility",
                        )
                      }
                    />
                    {item.isPublic && item.slug ? (
                      <MenuButton
                        icon={Link2}
                        label="Copy share link"
                        onClick={() => {
                          void navigator.clipboard
                            .writeText(`${window.location.origin}/theme/${item.slug}`)
                            .then(() => toast.success("Share link copied"))
                            .catch(() => toast.error("Could not copy the link."));
                          setMenuOpen(false);
                        }}
                      />
                    ) : null}
                    <MenuButton
                      icon={Download}
                      label="Publish to GitHub repo"
                      onClick={() =>
                        run(
                          () => publishThemeToGithub(item.id ?? ""),
                          "Theme published to GitHub",
                          "github",
                        )
                      }
                    />
                    <div className="my-1 h-px bg-border" />
                    <MenuButton
                      icon={Trash2}
                      label="Delete theme"
                      destructive
                      onClick={() => {
                        if (!window.confirm(`Delete “${item.name}”? This cannot be undone.`)) return;
                        run(() => deleteTheme(item.id ?? ""), "Theme deleted", "delete");
                      }}
                    />
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>

        <div className="p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="truncate text-sm font-semibold">{item.name}</h3>
              <p className="mt-0.5 text-[11px] text-muted">
                {categoryLabel(item.category)} · v{item.version}
                {item.author ? ` · ${item.author}` : ""}
              </p>
            </div>
          </div>
          <p className="mt-2 line-clamp-2 min-h-[2.4rem] text-xs leading-relaxed text-muted">
            {item.description || "No description."}
          </p>

          <div className="mt-3 flex items-center justify-between">
            <div className="flex gap-1.5">
              {[
                item.theme.colors.background,
                item.theme.colors.primary,
                item.theme.colors.secondary,
                item.theme.colors.accent,
                item.theme.colors.text,
              ].map((color, index) => (
                <span
                  key={`${color}-${index}`}
                  className="size-3.5 rounded-full border border-white/10"
                  style={{ background: color }}
                />
              ))}
            </div>
            <span className="text-[10px] text-[#7A7A85]">
              {item.createdAt ? formatDate(item.createdAt) : ""}
            </span>
          </div>

          <div className="mt-3 grid grid-cols-[1fr_auto_auto] gap-1.5">
            <Button type="button" size="sm" onClick={() => apply()} disabled={pending === "apply"}>
              {pending === "apply" ? <Loader2 className="animate-spin" /> : <Sparkles />}
              Apply theme
            </Button>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => setPreviewOpen(true)}
              aria-label="Preview theme"
            >
              <Eye />
            </Button>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={duplicate}
              disabled={pending === "duplicate"}
              aria-label="Duplicate theme"
            >
              {pending === "duplicate" ? <Loader2 className="animate-spin" /> : <Copy />}
            </Button>
          </div>
          <div className="mt-2 flex items-center justify-between text-[10px]">
            {item.id ? (
              <Link href={`/dashboard/themes/${item.id}`} className="text-muted hover:text-foreground">
                Edit in Theme Builder →
              </Link>
            ) : (
              <span className="text-muted">Save a copy to customize it</span>
            )}
            <span className="flex gap-2">
              <a
                href={themeExportUrl(item.source, "json")}
                className="text-muted hover:text-foreground"
              >
                JSON
              </a>
              <a
                href={themeExportUrl(item.source, "zip")}
                className="text-muted hover:text-foreground"
              >
                ZIP
              </a>
            </span>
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
            <Button type="button" variant="ghost" onClick={() => setPreviewOpen(false)}>
              Close
            </Button>
            {item.isOwn ? (
              <Button asChild variant="secondary">
                <Link href={`/dashboard/themes/${item.id}`}>
                  <Pencil /> Edit theme
                </Link>
              </Button>
            ) : (
              <Button type="button" variant="secondary" onClick={duplicate} disabled={pending === "duplicate"}>
                {pending === "duplicate" ? <Loader2 className="animate-spin" /> : <Copy />} Save a copy
              </Button>
            )}
            {activeSkinId ? (
              <Button
                type="button"
                variant="secondary"
                onClick={() => apply(activeSkinId)}
                disabled={pending === "skin"}
              >
                {pending === "skin" ? <Loader2 className="animate-spin" /> : <Check />} Apply to active
                skin
              </Button>
            ) : null}
            <Button type="button" onClick={() => apply()} disabled={pending === "apply"}>
              {pending === "apply" ? <Loader2 className="animate-spin" /> : <Sparkles />} Create skin
            </Button>
          </>
        }
      />
    </>
  );
}

function MenuButton({
  icon: Icon,
  label,
  onClick,
  destructive,
}: {
  icon: typeof Check;
  label: string;
  onClick: () => void;
  destructive?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs transition hover:bg-white/5 ${
        destructive ? "text-danger" : "text-muted hover:text-foreground"
      }`}
    >
      <Icon className="size-3.5" />
      {label}
    </button>
  );
}
