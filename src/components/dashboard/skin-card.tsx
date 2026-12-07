"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  Check,
  Copy,
  Globe2,
  Loader2,
  Lock,
  MoreHorizontal,
  Pencil,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { ApplyToGithub } from "@/components/dashboard/apply-to-github";
import { TemplateThumbnail } from "@/components/template-thumbnail";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { SkinRecord } from "@/lib/queries";
import { formatDate } from "@/lib/utils";
import {
  deleteSkin,
  duplicateSkin,
  setActiveSkin,
  setSkinVisibility,
} from "@/server/actions/skins";

export function SkinCard({ skin }: { skin: SkinRecord }) {
  const router = useRouter();
  const [pending, setPending] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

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

  return (
    <div className="group overflow-hidden rounded-2xl border border-border bg-card transition hover:border-[#3F3F46]">
      <div className="relative">
        <TemplateThumbnail
          template={{
            id: skin.id,
            name: skin.name,
            description: skin.description ?? "",
            category: "Creative",
            tags: [],
            config: skin.config,
          }}
          className="h-40"
        />
        <div className="absolute left-3 top-3 flex gap-1.5">
          {skin.isActive ? (
            <Badge variant="success">
              <Check className="size-3" /> Active
            </Badge>
          ) : null}
          {skin.isPublic ? (
            <Badge variant="accent">
              <Globe2 className="size-3" /> Shared
            </Badge>
          ) : null}
        </div>

        <div className="absolute right-3 top-3">
          <button
            type="button"
            onClick={() => setMenuOpen((value) => !value)}
            className="grid size-8 place-items-center rounded-lg border border-white/10 bg-black/50 text-white backdrop-blur transition hover:bg-black/70"
            aria-label={`Actions for ${skin.name}`}
            aria-expanded={menuOpen}
          >
            <MoreHorizontal className="size-4" />
          </button>
          {menuOpen && (
            <div className="absolute right-0 top-9 z-20 w-52 rounded-xl border border-border bg-[#131317] p-1.5 shadow-2xl">
              {!skin.isActive && (
                <MenuItem
                  icon={Check}
                  label="Set as active"
                  pending={pending === "active"}
                  onClick={() =>
                    run(() => setActiveSkin(skin.id), "Active skin updated", "active")
                  }
                />
              )}
              <MenuItem
                icon={Copy}
                label="Duplicate"
                pending={pending === "duplicate"}
                onClick={() =>
                  run(() => duplicateSkin(skin.id), "Skin duplicated", "duplicate")
                }
              />
              <MenuItem
                icon={skin.isPublic ? Lock : Globe2}
                label={skin.isPublic ? "Unpublish" : "Publish to marketplace"}
                pending={pending === "visibility"}
                onClick={() =>
                  run(
                    () => setSkinVisibility(skin.id, !skin.isPublic),
                    skin.isPublic ? "Skin unpublished" : "Skin published",
                    "visibility",
                  )
                }
              />
              <div className="my-1 h-px bg-border" />
              <MenuItem
                icon={Trash2}
                label="Delete skin"
                destructive
                pending={pending === "delete"}
                onClick={() => {
                  if (!window.confirm(`Delete “${skin.name}”? This cannot be undone.`)) return;
                  run(() => deleteSkin(skin.id), "Skin deleted", "delete");
                }}
              />
            </div>
          )}
        </div>
      </div>

      <div className="p-5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-sm font-semibold">{skin.name}</h3>
          <div className="flex gap-1">
            {[
              skin.config.theme.accent,
              skin.config.theme.badge,
              skin.config.theme.background,
            ].map((color, index) => (
              <span
                key={`${color}-${index}`}
                className="size-3 rounded-full border border-white/10"
                style={{ background: color }}
              />
            ))}
          </div>
        </div>
        <p className="mt-1.5 line-clamp-2 min-h-[2.5rem] text-xs leading-relaxed text-muted">
          {skin.description ?? "No description yet."}
        </p>
        <p className="mt-3 text-[11px] text-[#7A7A85]">
          Edited {formatDate(skin.updatedAt)}
          {skin.isPublic ? ` · ${skin.installs} installs` : ""}
        </p>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <Button asChild variant="secondary" size="sm">
            <Link href={`/dashboard/editor/${skin.id}`}>
              <Pencil /> Edit
            </Link>
          </Button>
          <ApplyToGithub skinId={skin.id} size="sm" variant="outline" label="Publish" />
        </div>
        {skin.isPublic && (
          <Link
            href={`/s/${skin.slug}`}
            className="mt-2 block text-center text-[11px] text-muted underline-offset-4 hover:text-foreground hover:underline"
          >
            View public page
          </Link>
        )}
      </div>
    </div>
  );
}

function MenuItem({
  icon: Icon,
  label,
  onClick,
  destructive,
  pending,
}: {
  icon: typeof Check;
  label: string;
  onClick: () => void;
  destructive?: boolean;
  pending?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={pending}
      className={`flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs transition hover:bg-white/5 ${
        destructive ? "text-danger" : "text-muted hover:text-foreground"
      }`}
    >
      {pending ? <Loader2 className="size-3.5 animate-spin" /> : <Icon className="size-3.5" />}
      {label}
    </button>
  );
}
