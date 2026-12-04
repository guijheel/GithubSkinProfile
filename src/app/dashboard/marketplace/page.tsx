import type { Metadata } from "next";
import Link from "next/link";
import { Search, Store } from "lucide-react";
import { listPublicSkins } from "@/lib/queries";
import { requireUser } from "@/lib/session";
import { MarketplaceCard } from "@/components/dashboard/marketplace-card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Marketplace" };
export const dynamic = "force-dynamic";

type Sort = "recent" | "popular" | "installs";

export default async function MarketplacePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; sort?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const q = params.q?.trim() ?? "";
  const sort: Sort =
    params.sort === "popular" || params.sort === "installs" ? params.sort : "recent";

  const skins = await listPublicSkins(user.id, { q, sort });

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium uppercase tracking-[0.16em] text-accent">Community</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">Marketplace</h1>
        <p className="mt-1.5 text-sm text-muted">
          Skins published by the community. Install a copy into your library and customize it
          freely.
        </p>
      </div>

      <div className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-card p-3 sm:flex-row sm:items-center">
        <form action="/dashboard/marketplace" className="flex flex-1 items-center gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted" />
            <input
              type="search"
              name="q"
              defaultValue={q}
              placeholder="Search skins, authors, styles…"
              className="input-base h-9 w-full pl-9"
              aria-label="Search marketplace"
            />
          </div>
          <input type="hidden" name="sort" value={sort} />
          <Button type="submit" size="sm" variant="secondary">
            Search
          </Button>
        </form>

        <div className="flex gap-1">
          {(
            [
              ["recent", "Recent"],
              ["popular", "Popular"],
              ["installs", "Most installed"],
            ] as [Sort, string][]
          ).map(([value, label]) => (
            <Link
              key={value}
              href={`/dashboard/marketplace?sort=${value}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
              className={cn(
                "rounded-md px-2.5 py-1.5 text-[11px] transition",
                sort === value
                  ? "bg-white/[0.07] text-foreground"
                  : "text-muted hover:text-foreground",
              )}
            >
              {label}
            </Link>
          ))}
        </div>
      </div>

      {skins.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card/40 px-6 py-20 text-center">
          <Store className="mx-auto size-6 text-accent" />
          <h2 className="mt-3 text-sm font-semibold">
            {q ? "No skin matches this search" : "The marketplace is empty"}
          </h2>
          <p className="mx-auto mt-1.5 max-w-sm text-xs text-muted">
            {q
              ? "Try a different keyword."
              : "Publish one of your skins from My Skins to seed the community gallery."}
          </p>
          <Button asChild variant="secondary" size="sm" className="mt-4">
            <Link href="/dashboard/skins">Go to My Skins</Link>
          </Button>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {skins.map((skin) => (
            <MarketplaceCard key={skin.id} skin={skin} />
          ))}
        </div>
      )}
    </div>
  );
}
