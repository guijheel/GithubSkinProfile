import type { Metadata } from "next";
import Link from "next/link";
import { Layers, LayoutTemplate } from "lucide-react";
import { listSkins } from "@/lib/queries";
import { requireUser } from "@/lib/session";
import { SkinCard } from "@/components/dashboard/skin-card";
import { NewSkinButton } from "@/components/dashboard/new-skin-button";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "My Skins" };

export default async function SkinsPage() {
  const user = await requireUser();
  const skins = await listSkins(user.id);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-accent">Library</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">My Skins</h1>
          <p className="mt-1.5 text-sm text-muted">
            {skins.length === 0
              ? "Design once, reuse everywhere."
              : `${skins.length} skin${skins.length === 1 ? "" : "s"} · publish, duplicate or share any of them.`}
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="secondary">
            <Link href="/dashboard/templates">
              <LayoutTemplate /> Templates
            </Link>
          </Button>
          <NewSkinButton />
        </div>
      </div>

      {skins.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card/50 px-6 py-20 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-accent/10 text-accent">
            <Layers className="size-6" />
          </span>
          <h2 className="mt-4 text-lg font-semibold">No skins yet</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted">
            Start from a template crafted by designers or build a blank skin from scratch.
          </p>
          <div className="mt-6 flex justify-center gap-2">
            <Button asChild variant="secondary">
              <Link href="/dashboard/templates">Browse templates</Link>
            </Button>
            <NewSkinButton />
          </div>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {skins.map((skin) => (
            <SkinCard key={skin.id} skin={skin} />
          ))}
        </div>
      )}
    </div>
  );
}
